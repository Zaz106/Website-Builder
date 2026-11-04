import { beforeEach, describe, expect, it, vi } from "vitest";
import { registry } from "@/blocks/registry";
import { createProject } from "@/core/project";
import { useProjectStore } from "../store/projectStore";
import { useEditorStore } from "../store/editorStore";
import { flushAutosave } from "./useAutosave";
import {
  duplicateProject,
  readVersions,
  restoreVersion,
  saveVersion,
  workspaceAction,
} from "./workspace";
import { repository } from "./repository";

vi.mock("./useAutosave", () => ({ flushAutosave: vi.fn(async () => {}) }));

describe("workspace persistence", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    vi.mocked(flushAutosave).mockReset().mockResolvedValue(undefined);
    const values = new Map<string, string>();
    vi.stubGlobal("localStorage", {
      getItem: (key: string) => values.get(key) ?? null,
      setItem: (key: string, value: string) => values.set(key, value),
      removeItem: (key: string) => values.delete(key),
    });
    useEditorStore.setState({ workspaceBusy: false, toast: null });
    useProjectStore.getState().load(createProject(registry));
    vi.spyOn(repository, "save").mockResolvedValue(undefined);
    vi.spyOn(repository, "setCurrentId").mockResolvedValue(undefined);
  });
  it("bounds durable snapshots and restores with a before-restore checkpoint", async () => {
    const original = useProjectStore.getState().project!;
    for (let i = 0; i < 12; i++) saveVersion(original, `Checkpoint ${i}`);
    expect(readVersions(original.id)).toHaveLength(10);
    const version = readVersions(original.id)[0];
    useProjectStore.getState().dispatch({ type: "project.rename", name: "Changed" });
    await restoreVersion(version);
    expect(useProjectStore.getState().project!.name).toBe(original.name);
    expect(readVersions(original.id)[0].project.name).toBe("Changed");
    expect(useProjectStore.getState().past).toHaveLength(0);
  });
  it("does not switch projects after a queued save failure", async () => {
    const original = useProjectStore.getState().project;
    vi.mocked(flushAutosave).mockRejectedValueOnce(new Error("Storage unavailable"));
    await duplicateProject();
    expect(useProjectStore.getState().project).toBe(original);
    expect(repository.setCurrentId).not.toHaveBeenCalled();
    expect(useEditorStore.getState().toast?.message).toBe("Storage unavailable");
    expect(useEditorStore.getState().workspaceBusy).toBe(false);
  });
  it("locks website edits while a workspace action drains saves", async () => {
    let release!: () => void;
    vi.mocked(flushAutosave).mockImplementationOnce(
      () =>
        new Promise<void>((resolve) => {
          release = resolve;
        }),
    );
    const action = vi.fn(async () => {});
    const pending = workspaceAction(action);
    expect(useProjectStore.getState().dispatch({ type: "project.rename", name: "Race" })).toBe(
      false,
    );
    expect(action).not.toHaveBeenCalled();
    release();
    await pending;
    expect(action).toHaveBeenCalledOnce();
  });
});
