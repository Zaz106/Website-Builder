import { registry } from "@/blocks/registry";
import { resolveContent, type LinkValue } from "@/core/blocks";
import { elementField } from "@/core/blocks/elements";
import type { Command } from "@/core/commands";
import { findSection, resolveShared, type ProjectDocument } from "@/core/project";

export type TextTarget = { sectionId: string; slot: string; itemKey?: string };

/** Only explicit, unambiguous field bindings can be edited directly on the canvas. */
export function inlineField(project: ProjectDocument, target: TextTarget) {
  const found = findSection(project, target.sectionId);
  if (!found) return null;
  const content = resolveShared(found.section, project.shared);
  const def = registry.get(content.variant);
  const paths = def?.design?.slots?.[target.slot]?.fields;
  if (!def || paths?.length !== 1) return null;
  const path = paths[0];
  const field = elementField(def, path);
  if (!field || !["text", "textarea", "link"].includes(field.kind)) return null;
  const values = resolveContent(def, content.props);
  const [key, child] = path.split(".");
  const items = child ? (values[key] as Record<string, unknown>[]) : [];
  const item = items.find((value) => value._key === target.itemKey);
  if (child && !item) return null;
  const value = child ? item![child] : values[key];
  const text = field.kind === "link" ? (value as LinkValue)?.label : value;
  if (typeof text !== "string") return null;
  return { path, variant: def.variant, field, text, value, key, child, items };
}

/** Resolve again at commit so reordered repeater items and shared sources keep their identity. */
export function inlineCommand(
  project: ProjectDocument,
  target: TextTarget,
  initial: NonNullable<ReturnType<typeof inlineField>>,
  text: string,
): Command | null {
  const current = inlineField(project, target);
  if (
    !current ||
    current.variant !== initial.variant ||
    current.path !== initial.path ||
    current.text !== initial.text
  )
    return null;
  const value =
    current.field.kind === "link" ? { ...(current.value as LinkValue), label: text } : text;
  const next = current.child
    ? current.items.map((item) =>
        item._key === target.itemKey ? { ...item, [current.child]: value } : item,
      )
    : value;
  return {
    type: "section.updateProps",
    sectionId: target.sectionId,
    props: { [current.key]: next },
  };
}
