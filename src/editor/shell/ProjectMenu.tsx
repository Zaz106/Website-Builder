"use client";
import { ChevronRight, File, Pencil, Eye, Bell, CircleHelp } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Button, Menu } from "../ui/controls";
import { useEditorStore } from "../store/editorStore";
import { dispatch, useProject, useProjectStore } from "../store/projectStore";
import { repository, type ProjectSummary } from "../persistence/repository";
import {
  deleteProject,
  duplicateProject,
  newProject,
  openProject,
  readVersions,
  restoreVersion,
  saveVersion,
  workspaceAction,
  type Version,
} from "../persistence/workspace";
import { flushAutosave } from "../persistence/useAutosave";
import { copySelection, pasteSelection } from "../persistence/clipboard";
import styles from "./shell.module.css";

export function ProjectMenu() {
  const project = useProject();
  const selection = useEditorStore((s) => s.selection);
  const status = useEditorStore((s) => s.saveStatus);
  const hasCopy = useEditorStore((s) => s.clipboardAvailable);
  const past = useProjectStore((s) => s.past.length);
  const future = useProjectStore((s) => s.future.length);
  const [dialog, setDialog] = useState<"open" | "versions" | "delete" | null>(null);
  const [projects, setProjects] = useState<ProjectSummary[]>([]);
  const [versions, setVersions] = useState<Version[]>([]);
  const ref = useRef<HTMLDialogElement>(null);
  const report = (error: unknown) =>
    useEditorStore.getState().showToast((error as Error).message, "error");
  useEffect(() => {
    if (dialog) ref.current?.showModal();
    else ref.current?.close();
  }, [dialog]);
  const openVersions = () => {
    try {
      setVersions(readVersions(project.id));
      setDialog("versions");
    } catch (e) {
      report(e);
    }
  };
  const section = selection?.kind === "section" && !selection.slot ? selection.id : null;
  return (
    <>
      <Menu
        align="left"
        placement="right"
        trigger={({ open, toggle }) => (
          <Button
            icon
            variant="ghost"
            className={styles.flatIcon}
            aria-label="Project menu"
            aria-haspopup="menu"
            aria-expanded={open}
            onClick={toggle}
          >
            <ChevronRight size={16} />
          </Button>
        )}
        items={[
          {
            label: "File",
            icon: <File size={15} />,
            children: [
              { label: "New Project", onSelect: () => void newProject() },
              {
                label: "Open Project",
                onSelect: () => {
                  void repository
                    .list()
                    .then((items) => {
                      setProjects(items);
                      setDialog("open");
                    })
                    .catch(report);
                },
              },
              { label: "Version History", onSelect: openVersions },
              {
                label: status === "saved" ? "Saved" : "Save",
                disabled: status === "saved",
                hint: "Ctrl/Cmd+S",
                onSelect: () => void workspaceAction(flushAutosave),
              },
              { label: "Duplicate Project", onSelect: () => void duplicateProject() },
              { label: "Delete Project", onSelect: () => setDialog("delete") },
            ],
          },
          {
            label: "Edit",
            icon: <Pencil size={15} />,
            children: [
              {
                label: "Undo",
                hint: "Ctrl/Cmd+Z",
                disabled: !past,
                onSelect: () => useProjectStore.getState().undo(),
              },
              {
                label: "Redo",
                hint: "Ctrl/Cmd+Shift+Z",
                disabled: !future,
                onSelect: () => useProjectStore.getState().redo(),
              },
              {
                label: "Copy section",
                hint: "Ctrl/Cmd+C",
                disabled: !section,
                onSelect: copySelection,
              },
              {
                label: "Paste section",
                hint: "Ctrl/Cmd+V",
                disabled: !hasCopy,
                onSelect: pasteSelection,
              },
              {
                label: "Duplicate section",
                hint: "Ctrl/Cmd+D",
                disabled: !section,
                onSelect: () => {
                  if (section) dispatch({ type: "section.duplicate", sectionId: section });
                },
              },
            ],
          },
          {
            label: "View",
            icon: <Eye size={15} />,
            children: [
              ...(["brief", "canvas", "flow"] as const).map((view) => ({
                label: view[0].toUpperCase() + view.slice(1),
                onSelect: () => useEditorStore.getState().setView(view),
              })),
              { label: "AI", onSelect: () => useEditorStore.getState().setAiDialogOpen(true) },
            ],
          },
          {
            label: "Notifications",
            icon: <Bell size={15} />,
            disabled: true,
            hint: "Accounts not connected",
          },
          { label: "divider", separator: true },
          {
            label: "Help & account",
            icon: <CircleHelp size={15} />,
            children: [
              {
                label: "Keyboard shortcuts",
                onSelect: () => useEditorStore.getState().setWorkspaceDialog("help"),
              },
              { label: "Demo video", disabled: true, hint: "No video configured" },
              { label: "Support", disabled: true, hint: "No destination configured" },
              { label: "account-divider", separator: true },
              {
                label: "Manage Account",
                onSelect: () => useEditorStore.getState().setWorkspaceDialog("manage"),
              },
              { label: "Log Out", disabled: true },
            ],
          },
        ]}
      />
      <dialog
        ref={ref}
        className={styles.workspaceDialog}
        aria-label={
          dialog === "open"
            ? "Open project"
            : dialog === "delete"
              ? "Delete project"
              : "Version history"
        }
        onCancel={() => setDialog(null)}
        onClose={() => setDialog(null)}
      >
        <div className={styles.dialogHeading}>
          <h2>
            {dialog === "open"
              ? "Open project"
              : dialog === "delete"
                ? "Delete project"
                : "Version history"}
          </h2>
          <Button onClick={() => setDialog(null)}>Close</Button>
        </div>
        {dialog === "open" &&
          projects.map((p) => (
            <Button
              key={p.id}
              disabled={p.id === project.id}
              onClick={() => {
                setDialog(null);
                void openProject(p.id);
              }}
            >
              {p.name}
            </Button>
          ))}
        {dialog === "delete" && (
          <>
            <p>
              Delete “{project.name}” from this browser? This also removes its version history and
              cannot be undone.
            </p>
            <Button
              variant="danger"
              onClick={() => {
                setDialog(null);
                void deleteProject();
              }}
            >
              Delete project permanently
            </Button>
          </>
        )}
        {dialog === "versions" && (
          <>
            <p>
              Up to 10 explicit checkpoints, stored in this browser. Restoring first saves the
              current project as a checkpoint.
            </p>
            <Button
              onClick={() => {
                try {
                  saveVersion(project);
                  setVersions(readVersions(project.id));
                } catch (e) {
                  report(e);
                }
              }}
            >
              Create checkpoint
            </Button>
            {versions.map((v) => (
              <div key={v.id}>
                <span>
                  {v.name} · {new Date(v.at).toLocaleString()}
                </span>
                <Button
                  onClick={() => {
                    setDialog(null);
                    void restoreVersion(v);
                  }}
                >
                  Restore
                </Button>
              </div>
            ))}
          </>
        )}
      </dialog>
    </>
  );
}
