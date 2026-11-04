import { registry } from "@/blocks/registry";
import { createId, createProject, migrateProject, type ProjectDocument } from "@/core/project";
import { useEditorStore } from "../store/editorStore";
import { useProjectStore } from "../store/projectStore";
import { repository } from "./repository";
import { flushAutosave } from "./useAutosave";

export type Version = { id: string; name: string; at: string; project: ProjectDocument };
const versionKey = (id: string) => `builder:versions:${id}`;
export function readVersions(id: string): Version[] {
  const value: unknown = JSON.parse(localStorage.getItem(versionKey(id)) ?? "[]");
  if (!Array.isArray(value)) throw new Error("Stored version history is invalid.");
  return value
    .slice(0, 10)
    .filter(
      (v) =>
        v &&
        typeof v.id === "string" &&
        typeof v.name === "string" &&
        typeof v.at === "string" &&
        v.project?.id === id,
    );
}
export function saveVersion(project: ProjectDocument, name = "Checkpoint") {
  const versions = [
    { id: createId("version"), name: name.slice(0, 80), at: new Date().toISOString(), project },
    ...readVersions(project.id),
  ].slice(0, 10);
  // Keep a bounded history independent of website data. Failure is visible; never claim a save.
  while (versions.length > 1 && JSON.stringify(versions).length > 3_000_000) versions.pop();
  const raw = JSON.stringify(versions);
  if (raw.length > 3_000_000)
    throw new Error(
      "This project is too large for local version history. Export a backup instead.",
    );
  localStorage.setItem(versionKey(project.id), raw);
}

export async function workspaceAction(action: () => Promise<void>) {
  if (useEditorStore.getState().workspaceBusy) return;
  useEditorStore.setState({ workspaceBusy: true });
  try {
    await flushAutosave();
    await action();
  } catch (error) {
    useEditorStore.getState().showToast((error as Error).message, "error");
  } finally {
    useEditorStore.setState({ workspaceBusy: false });
  }
}

async function activate(project: ProjectDocument) {
  await repository.save(project);
  await repository.setCurrentId(project.id);
  useProjectStore.getState().load(project);
  useEditorStore.setState({
    activePageId: project.pages[0].id,
    selection: null,
    previewStates: {},
    blockPicker: null,
    saveStatus: "saved",
    view: "canvas",
  });
  useEditorStore.getState().requestFit();
}

export const newProject = () =>
  workspaceAction(() => activate(createProject(registry, "Untitled site")));
export const openProject = (id: string) =>
  workspaceAction(async () => {
    const { project, warnings } = migrateProject(await repository.load(id), registry);
    await activate(project);
    if (warnings.length) useEditorStore.getState().showToast(warnings.join(" "));
  });
export const duplicateProject = () =>
  workspaceAction(async () => {
    const current = useProjectStore.getState().project!;
    const project = structuredClone(current);
    project.id = createId("project");
    project.name = `${project.name} copy`.slice(0, 80);
    project.createdAt = project.updatedAt = new Date().toISOString();
    await activate(project);
  });
export const deleteProject = () =>
  workspaceAction(async () => {
    const current = useProjectStore.getState().project!;
    const other = (await repository.list()).find((p) => p.id !== current.id);
    const next = other
      ? migrateProject(await repository.load(other.id), registry).project
      : createProject(registry, "Untitled site");
    // The previous save queue has drained before deletion; it cannot resurrect this project.
    await activate(next);
    await repository.remove(current.id);
    localStorage.removeItem(versionKey(current.id));
  });
export const restoreVersion = (version: Version) =>
  workspaceAction(async () => {
    const current = useProjectStore.getState().project!;
    if (version.project.id !== current.id)
      throw new Error("This version belongs to a different project.");
    const restored = migrateProject(version.project, registry).project;
    saveVersion(current, "Before restore");
    await activate(restored);
  });
