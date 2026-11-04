import {
  getDefaultContent,
  resolveContent,
  sanitizeProps,
  type AnyBlockDefinition,
  type BlockRegistry,
} from "../blocks";
import {
  assetStorageSize,
  collectAssetRefs,
  isValidAsset,
  projectAssetRefs,
} from "../project/assets";
import {
  cloneData,
  cloneSection,
  createPage,
  createProject,
  createSection,
  createSharedInstance,
  sharedFromSection,
  themeFromKit,
} from "../project/factory";
import { createId, slugify, uniqueSlug } from "../project/ids";
import { findPage, findSection } from "../project/queries";
import { pruneShared } from "../project/shared";
import type {
  PageDocument,
  ProjectDocument,
  SectionInstance,
  SharedSection,
} from "../project/types";
import { isHexColor } from "../theme/color";
import { findKit } from "../theme/kits";
import { LAYOUT_CONTROLS } from "../theme/layout";
import { sanitizeOverrides } from "../theme/overrides";
import { isElementRole, isValidSlotValue, roleControls } from "../theme/slots";
import type { PaletteColors } from "../theme/types";
import type { Command, ThemePatch } from "./types";
import { internalCommandSchema } from "./schema";
import { isSafeImageSrc } from "../blocks/media";
import { isFontName } from "../theme/fonts";

export class CommandError extends Error {}

export type CommandContext = { registry: BlockRegistry };

const MAX_NAME = 80;

function fail(message: string): never {
  throw new CommandError(message);
}

function requirePage(doc: ProjectDocument, pageId: string) {
  return findPage(doc, pageId) ?? fail(`Page ${pageId} not found`);
}

function requireSection(doc: ProjectDocument, sectionId: string) {
  return findSection(doc, sectionId) ?? fail(`Section ${sectionId} not found`);
}

function requireShared(doc: ProjectDocument, sharedId: string) {
  return doc.shared[sharedId] ?? fail(`Shared component ${sharedId} not found`);
}

function requireBlock(ctx: CommandContext, variant: string): AnyBlockDefinition {
  return ctx.registry.get(variant) ?? fail(`Unknown block "${variant}"`);
}

function requireName(name: string, what: string) {
  const trimmed = name.trim().slice(0, MAX_NAME);
  if (!trimmed) fail(`${what} name can't be empty`);
  return trimmed;
}

function placementOf(ctx: CommandContext, variant: string) {
  return ctx.registry.get(variant)?.placement;
}

/** Index range where unpinned ("flow") sections may sit, given the pinned start/end blocks. */
function flowRange(ctx: CommandContext, page: PageDocument, ignoreId?: string) {
  const sections = page.sections.filter((s) => s.id !== ignoreId);
  let start = 0;
  while (start < sections.length && placementOf(ctx, sections[start].variant) === "start") start++;
  let end = sections.length;
  while (end > start && placementOf(ctx, sections[end - 1].variant) === "end") end--;
  return { start, end };
}

function targetIndex(
  ctx: CommandContext,
  page: PageDocument,
  def: AnyBlockDefinition,
  requested: number | undefined,
  ignoreId?: string,
) {
  const { start, end } = flowRange(ctx, page, ignoreId);
  if (def.placement === "start") return start;
  if (def.placement === "end") return page.sections.length - (ignoreId ? 1 : 0);
  if (requested === undefined) return end;
  return Math.min(Math.max(requested, start), end);
}

function assertRoom(page: PageDocument, def: AnyBlockDefinition) {
  if (def.maxPerPage === undefined) return;
  const count = page.sections.filter((s) => s.type === def.type).length;
  if (count >= def.maxPerPage) fail(`A page can only have ${def.maxPerPage} ${def.category} block`);
}

/** Nav/footer (and anything with maxPerPage) occupy a single slot: adding another one swaps it. */
function occupiedSlot(page: PageDocument, def: AnyBlockDefinition) {
  if (def.maxPerPage === undefined) return null;
  const same = page.sections.filter((s) => s.type === def.type);
  return same.length >= def.maxPerPage ? same[0] : null;
}

type Content = {
  variant: string;
  version: number;
  props: Record<string, unknown>;
  overrides?: SectionInstance["overrides"];
};

function applyVariant(section: Content, def: AnyBlockDefinition) {
  section.props = { ...getDefaultContent(def), ...sanitizeProps(def, section.props) };
  section.variant = def.variant;
  section.version = def.version;
  section.overrides = sanitizeOverrides(section.overrides, def.design?.slots, def.design?.root);
}

/** Where a section's content lives: its shared source, or the section itself. */
function contentOf(
  doc: ProjectDocument,
  section: SectionInstance,
): SectionInstance | SharedSection {
  return (section.sharedId && doc.shared[section.sharedId]) || section;
}

/** Instances mirror their source's type, variant and version so page rules keep working. */
function syncInstances(doc: ProjectDocument, source: SharedSection) {
  for (const page of doc.pages) {
    for (const s of page.sections) {
      if (s.sharedId !== source.id) continue;
      s.type = source.type;
      s.variant = source.variant;
      s.version = source.version;
    }
  }
}

function detach(doc: ProjectDocument, section: SectionInstance) {
  const source = section.sharedId ? doc.shared[section.sharedId] : undefined;
  delete section.sharedId;
  if (!source) return;
  section.props = cloneData(source.props);
  if (source.overrides) section.overrides = cloneData(source.overrides);
  else delete section.overrides;
}

/** Inserts a ready-made section, replacing the page's single nav/footer slot if it's taken. */
function insertSection(
  ctx: CommandContext,
  page: PageDocument,
  section: SectionInstance,
  index: number | undefined,
) {
  const def = requireBlock(ctx, section.variant);
  const slot = occupiedSlot(page, def);
  if (slot) {
    page.sections.splice(page.sections.indexOf(slot), 1, section);
    return;
  }
  page.sections.splice(targetIndex(ctx, page, def, index), 0, section);
}

function touch(doc: ProjectDocument) {
  doc.updatedAt = new Date().toISOString();
}

function applyThemeStyles(doc: ProjectDocument, styles: NonNullable<ThemePatch["styles"]>) {
  for (const [role, patch] of Object.entries(styles)) {
    if (!isElementRole(role)) fail(`Unknown element role "${role}"`);
    const controls = new Map(roleControls(role).map((c) => [c.key as string, c.control]));
    const next = { ...doc.theme.styles[role] };
    for (const [key, value] of Object.entries(patch ?? {})) {
      if (value === null) {
        delete next[key];
        continue;
      }
      const control = controls.get(key) ?? fail(`${role} has no "${key}" style`);
      if (!isValidSlotValue(control, value))
        fail(`"${String(value)}" is not a valid ${role} ${key}`);
      next[key] = value;
    }
    if (Object.keys(next).length) doc.theme.styles[role] = next;
    else delete doc.theme.styles[role];
  }
}

function applyThemeLayout(doc: ProjectDocument, layout: NonNullable<ThemePatch["layout"]>) {
  for (const key of ["width", "spacing"] as const) {
    const value = layout[key];
    if (value === undefined) continue;
    if (value === null) {
      delete doc.theme.layout[key];
      continue;
    }
    const control = LAYOUT_CONTROLS[key];
    if (!(value >= control.min && value <= control.max))
      fail(`${key} must be ${control.min}–${control.max}px`);
    doc.theme.layout[key] = value;
  }
}

/**
 * Applies a command by mutating `doc` in place. Designed to run inside an Immer producer so the
 * store gets patches for undo/redo, but works on any plain object. Throws CommandError when the
 * command is invalid. Atomic rollback for batches is provided by the caller's Immer transaction.
 */
export function applyCommand(doc: ProjectDocument, cmd: Command, ctx: CommandContext): void {
  const parsed = internalCommandSchema.safeParse(cmd);
  if (!parsed.success) fail(`Invalid command: ${parsed.error.issues[0]?.message}`);
  cmd = parsed.data;
  const claimed =
    "newPageId" in cmd
      ? cmd.newPageId
      : "newSectionId" in cmd
        ? cmd.newSectionId
        : cmd.type === "page.add"
          ? cmd.pageId
          : cmd.type === "section.add" || cmd.type === "shared.insert"
            ? cmd.sectionId
            : undefined;
  if (
    claimed &&
    doc.pages.some((p) => p.id === claimed || p.sections.some((s) => s.id === claimed))
  )
    fail(`Identifier ${claimed} already exists`);
  switch (cmd.type) {
    case "theme.brand": {
      if (Object.values(cmd.brand.logos).some((logo) => !isSafeImageSrc(logo.src)))
        fail("Use an uploaded image or a safe image URL for the logo.");
      const next = cloneData(cmd.brand);
      const previous = doc.theme.brand;
      if (next.activeThemeId && next.activeThemeId !== previous?.activeThemeId) {
        const old = next.themes?.find((t) => t.id === previous?.activeThemeId);
        if (old) {
          old.palettes = cloneData(doc.theme.palettes);
          old.fonts = { ...doc.theme.fonts };
        }
        const active =
          next.themes?.find((t) => t.id === next.activeThemeId) ?? fail("Active theme must exist");
        doc.theme.palettes = cloneData(active.palettes);
        doc.theme.fonts = { ...active.fonts };
        delete doc.theme.kit;
      }
      doc.theme.brand = next;
      break;
    }
    case "project.rename": {
      doc.name = requireName(cmd.name, "Project");
      break;
    }

    case "project.reset": {
      const fresh = createProject(ctx.registry, doc.name);
      doc.theme = fresh.theme;
      doc.pages = fresh.pages;
      doc.assets = fresh.assets;
      doc.shared = fresh.shared;
      break;
    }

    case "theme.update": {
      const { colors, fonts, styles, layout, showBadge } = cmd.patch;
      const mode = cmd.patch.mode ?? doc.theme.mode;
      for (const [key, value] of Object.entries(colors ?? {})) {
        if (value === undefined) continue;
        if (!isHexColor(value)) fail(`"${value}" is not a #rrggbb colour`);
        if (!(key in doc.theme.palettes[mode])) fail(`Unknown colour "${key}"`);
        doc.theme.palettes[mode][key as keyof PaletteColors] = value;
      }
      if (styles) applyThemeStyles(doc, styles);
      if (layout) applyThemeLayout(doc, layout);
      if (Object.values(fonts ?? {}).some((value) => value !== undefined && !isFontName(value)))
        fail("Invalid font family");
      if (fonts?.heading?.trim()) doc.theme.fonts.heading = fonts.heading.trim();
      if (fonts?.body?.trim()) doc.theme.fonts.body = fonts.body.trim();
      if (showBadge !== undefined) doc.theme.showBadge = showBadge;
      const concept = doc.theme.brand?.themes?.find((t) => t.id === doc.theme.brand?.activeThemeId);
      if (concept) {
        concept.palettes = cloneData(doc.theme.palettes);
        concept.fonts = { ...doc.theme.fonts };
      }
      break;
    }

    case "theme.applyKit": {
      const kit = findKit(cmd.name) ?? fail(`Unknown style kit "${cmd.name}"`);
      doc.theme = themeFromKit(kit, doc.theme.mode);
      break;
    }

    case "theme.setMode": {
      doc.theme.mode = cmd.mode;
      break;
    }

    case "page.add": {
      const name = cmd.name.trim().slice(0, MAX_NAME) || "New page";
      const page = createPage(ctx.registry, {
        name,
        slug: uniqueSlug(
          name,
          doc.pages.map((p) => p.slug),
        ),
        shared: doc.shared,
      });
      if (cmd.pageId) page.id = cmd.pageId;
      doc.pages.push(page);
      break;
    }

    case "page.update": {
      const page = requirePage(doc, cmd.pageId);
      if (cmd.name !== undefined) page.name = requireName(cmd.name, "Page");
      if (cmd.slug !== undefined) {
        if (page.slug === "") fail("The home page's address can't be changed");
        const slug = slugify(cmd.slug);
        if (!slug) fail("Page address can't be empty");
        if (doc.pages.some((p) => p !== page && p.slug === slug))
          fail(`"/${slug}" is already used`);
        page.slug = slug;
      }
      if (cmd.seo) Object.assign(page.seo, cmd.seo);
      break;
    }

    case "page.duplicate": {
      const source = requirePage(doc, cmd.pageId);
      const name = `${source.name} copy`;
      const copy: PageDocument = {
        ...cloneData(source),
        id: cmd.newPageId ?? createId("page"),
        name,
        slug: uniqueSlug(
          name,
          doc.pages.map((p) => p.slug),
        ),
        sections: source.sections.map(cloneSection),
      };
      doc.pages.splice(doc.pages.indexOf(source) + 1, 0, copy);
      break;
    }

    case "page.remove": {
      const page = requirePage(doc, cmd.pageId);
      if (page.slug === "") fail("The home page can't be deleted");
      doc.pages.splice(doc.pages.indexOf(page), 1);
      break;
    }

    case "page.move": {
      const page = requirePage(doc, cmd.pageId);
      const from = doc.pages.indexOf(page);
      const to = Math.min(Math.max(cmd.toIndex, 0), doc.pages.length - 1);
      doc.pages.splice(from, 1);
      doc.pages.splice(to, 0, page);
      break;
    }

    case "section.add": {
      const page = requirePage(doc, cmd.pageId);
      const def = requireBlock(ctx, cmd.variant);
      const slot = occupiedSlot(page, def);
      if (slot) {
        if (slot.variant === def.variant) return;
        const target = contentOf(doc, slot);
        applyVariant(target, def);
        if (slot.sharedId && target !== slot) syncInstances(doc, target as SharedSection);
        break;
      }
      const section = createSection(def);
      if (cmd.sectionId) section.id = cmd.sectionId;
      page.sections.splice(targetIndex(ctx, page, def, cmd.index), 0, section);
      break;
    }

    case "section.remove": {
      const { page, index } = requireSection(doc, cmd.sectionId);
      page.sections.splice(index, 1);
      break;
    }

    case "section.paste": {
      const page = requirePage(doc, cmd.pageId);
      const def = requireBlock(ctx, cmd.section.variant);
      if (cmd.section.version > def.version) fail("This block was copied from a newer builder.");
      const section = cloneData(cmd.section);
      section.id = createId("sec");
      delete section.sharedId;
      delete section.interactions;
      if (section.version < def.version && def.migrate)
        section.props = def.migrate(section.props, section.version);
      section.type = def.type;
      applyVariant(section, def);
      if (
        section.overrides?.scheme &&
        !doc.theme.brand?.schemes.some((s) => s.id === section.overrides?.scheme)
      )
        delete section.overrides.scheme;
      insertSection(ctx, page, section, undefined);
      break;
    }

    case "section.duplicate": {
      const { page, section, index } = requireSection(doc, cmd.sectionId);
      const def = ctx.registry.get(section.variant);
      if (def) assertRoom(page, def);
      const copy = cloneSection(section);
      if (cmd.newSectionId) copy.id = cmd.newSectionId;
      page.sections.splice(index + 1, 0, copy);
      break;
    }

    case "section.move": {
      const { page, section, index } = requireSection(doc, cmd.sectionId);
      const def = ctx.registry.get(section.variant);
      if (def?.placement) break;
      const to = def
        ? targetIndex(ctx, page, def, cmd.toIndex, section.id)
        : Math.min(Math.max(cmd.toIndex, 0), page.sections.length - 1);
      page.sections.splice(index, 1);
      page.sections.splice(to, 0, section);
      break;
    }

    case "section.setVariant": {
      const { section } = requireSection(doc, cmd.sectionId);
      const def = requireBlock(ctx, cmd.variant);
      if (def.type !== section.type) fail(`"${def.label}" is not a ${section.type} block`);
      const target = contentOf(doc, section);
      applyVariant(target, def);
      // Slots differ between variants; keep only the ones the new variant declares.
      const overrides = sanitizeOverrides(target.overrides, def.design?.slots, def.design?.root);
      if (overrides) target.overrides = overrides;
      else delete target.overrides;
      if (target !== section) syncInstances(doc, target as SharedSection);
      break;
    }

    case "section.updateProps": {
      const { section } = requireSection(doc, cmd.sectionId);
      const target = contentOf(doc, section);
      const def = ctx.registry.get(target.variant);
      const props = def ? sanitizeProps(def, cmd.props) : cmd.props;
      Object.assign(target.props, props);
      break;
    }

    case "section.setOverrides": {
      const { section } = requireSection(doc, cmd.sectionId);
      const target = contentOf(doc, section);
      const def = ctx.registry.get(target.variant);
      const overrides = sanitizeOverrides(cmd.overrides, def?.design?.slots, def?.design?.root);
      if (overrides) target.overrides = overrides;
      else delete target.overrides;
      break;
    }

    case "section.update": {
      const { section } = requireSection(doc, cmd.sectionId);
      if (cmd.hidden !== undefined) {
        if (cmd.hidden) section.hidden = true;
        else delete section.hidden;
      }
      if (cmd.name !== undefined) {
        const name = cmd.name.trim().slice(0, MAX_NAME);
        if (name) section.name = name;
        else delete section.name;
      }
      break;
    }

    case "shared.create": {
      const { section } = requireSection(doc, cmd.sectionId);
      if (section.sharedId) fail("That section is already shared");
      const def = ctx.registry.get(section.variant);
      const source = sharedFromSection(
        section,
        cmd.name?.trim().slice(0, MAX_NAME) || section.name || def?.label || section.type,
      );
      if (cmd.sharedId) {
        if (doc.shared[cmd.sharedId]) fail(`Shared component ${cmd.sharedId} already exists`);
        source.id = cmd.sharedId;
      }
      doc.shared[source.id] = source;
      section.sharedId = source.id;
      section.props = {};
      delete section.overrides;
      break;
    }

    case "shared.insert": {
      const page = requirePage(doc, cmd.pageId);
      const source = requireShared(doc, cmd.sharedId);
      const instance = createSharedInstance(source);
      if (cmd.sectionId) instance.id = cmd.sectionId;
      insertSection(ctx, page, instance, cmd.index);
      break;
    }

    case "shared.detach": {
      const { section } = requireSection(doc, cmd.sectionId);
      if (!section.sharedId) fail("That section isn't shared");
      detach(doc, section);
      break;
    }

    case "shared.rename": {
      requireShared(doc, cmd.sharedId).name = requireName(cmd.name, "Component");
      break;
    }

    case "asset.add": {
      // Re-checked here as well as in commandSchema: this is the one gate every edit passes.
      if (!isValidAsset(cmd.asset)) fail("That image couldn't be accepted");
      if (doc.assets[cmd.asset.id]) fail(`Asset ${cmd.asset.id} already exists`);
      if (assetStorageSize(doc) + cmd.asset.src.length > 25_000_000)
        fail("Library storage limit reached. Remove unused assets before adding more.");
      doc.assets[cmd.asset.id] = cloneData(cmd.asset);
      break;
    }

    case "asset.update": {
      const asset = doc.assets[cmd.assetId] ?? fail(`Asset ${cmd.assetId} not found`);
      if (asset.type !== "image") fail("Only images have alt text and focal points.");
      if (cmd.alt !== undefined) asset.alt = cmd.alt.slice(0, 500);
      if (cmd.focalPoint === null) delete asset.focalPoint;
      else if (cmd.focalPoint) {
        const { x, y } = cmd.focalPoint;
        if (![x, y].every((n) => Number.isFinite(n) && n >= 0 && n <= 1))
          fail("Focal point must be between 0 and 1");
        asset.focalPoint = { x, y };
      }
      break;
    }
    case "asset.remove": {
      const defaults = collectAssetRefs(
        [...doc.pages.flatMap((page) => page.sections), ...Object.values(doc.shared)].map(
          (section) => {
            const definition = ctx.registry.get(section.variant);
            return {
              props: definition ? resolveContent(definition, section.props) : section.props,
            };
          },
        ),
      );
      if (projectAssetRefs(doc).has(cmd.assetId) || defaults.has(cmd.assetId))
        fail("This asset is still used. Remove its references before deleting it.");
      delete doc.assets[cmd.assetId];
      break;
    }

    default: {
      const unknown: never = cmd;
      fail(`Unknown command ${(unknown as { type: string }).type}`);
    }
  }
  pruneShared(doc);
  touch(doc);
}
