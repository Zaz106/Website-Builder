import {
  collectAssetRefs,
  resolveShared,
  findSection,
  type Asset,
  type SectionInstance,
} from "@/core/project";
import { assetSchema, sectionSchema } from "@/core/project/schema";
import { useEditorStore } from "../store/editorStore";
import { dispatch, useProjectStore } from "../store/projectStore";
import type { Command } from "@/core/commands";
import { registry } from "@/blocks/registry";
import { resolveContent } from "@/core/blocks";

type Payload = { format: "builder-section-1"; section: SectionInstance; assets: Asset[] };
let localCopy: string | undefined;
export function copySelection() {
  const { selection } = useEditorStore.getState();
  const project = useProjectStore.getState().project;
  if (!project || selection?.kind !== "section" || selection.slot) return;
  const found = findSection(project, selection.id);
  if (!found) return;
  const section = structuredClone(resolveShared(found.section, project.shared));
  delete section.sharedId;
  const definition = registry.get(section.variant);
  if (definition) section.props = resolveContent(definition, section.props, { storage: true });
  const refs = collectAssetRefs([section]);
  const payload: Payload = {
    format: "builder-section-1",
    section,
    assets: Object.values(project.assets).filter((a) => refs.has(a.id)),
  };
  localCopy = JSON.stringify(payload);
  useEditorStore.setState({ clipboardAvailable: true });
  useEditorStore.getState().showToast("Section copied to the workspace clipboard.");
}
export function hasSelectionCopy() {
  return !!localCopy;
}
export function pasteSelection() {
  const project = useProjectStore.getState().project;
  if (!project || !localCopy) return;
  try {
    if (localCopy.length > 26_000_000) throw new Error("Copied section is too large.");
    const raw = JSON.parse(localCopy) as Payload;
    if (raw.format !== "builder-section-1" || !Array.isArray(raw.assets))
      throw new Error("Invalid copied section.");
    const section = sectionSchema.parse(raw.section);
    const assets = raw.assets.map((a) => assetSchema.parse(a) as Asset);
    const commands: Command[] = [];
    for (const asset of assets) {
      if (
        project.assets[asset.id] &&
        JSON.stringify(project.assets[asset.id]) !== JSON.stringify(asset)
      )
        throw new Error("An asset identifier conflicts with this project.");
      if (!project.assets[asset.id]) commands.push({ type: "asset.add", asset });
    }
    commands.push({
      type: "section.paste",
      pageId: useEditorStore.getState().activePageId ?? project.pages[0].id,
      section,
    });
    dispatch(commands);
  } catch (e) {
    useEditorStore.getState().showToast((e as Error).message, "error");
  }
}
