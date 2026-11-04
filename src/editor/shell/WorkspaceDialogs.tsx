"use client";

import { Trash2, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import {
  MAX_NOTE_LENGTH,
  MAX_NOTES,
  notesKey,
  parseNotes,
  type PersonalNote,
} from "../notes/personalNotes";
import { useEditorStore } from "../store/editorStore";
import { useProject } from "../store/projectStore";
import { Button, TextArea } from "../ui/controls";
import styles from "./shell.module.css";

const TITLES = {
  account: "Profile details",
  upgrade: "Upgrade plan",
  manage: "Manage account",
  help: "Help",
  share: "Share site",
  notes: "Personal notes",
};

export function WorkspaceDialogs() {
  const kind = useEditorStore((s) => s.workspaceDialog);
  const project = useProject();
  const ref = useRef<HTMLDialogElement>(null);
  const close = () => useEditorStore.getState().setWorkspaceDialog(null);
  useEffect(() => {
    const dialog = ref.current;
    if (kind && !dialog?.open) dialog?.showModal();
    if (!kind && dialog?.open) dialog.close();
  }, [kind]);
  return (
    <dialog
      ref={ref}
      className={styles.workspaceDialog}
      aria-labelledby="workspace-dialog-title"
      onCancel={close}
      onClose={close}
      onClick={(e) => {
        if (e.target === e.currentTarget) close();
      }}
    >
      <div className={styles.dialogHeading}>
        <h2 id="workspace-dialog-title">{kind ? TITLES[kind] : "Workspace"}</h2>
        <Button icon variant="ghost" aria-label="Close dialog" onClick={close}>
          <X size={16} />
        </Button>
      </div>
      {kind === "account" && (
        <>
          <p>You are using a local workspace. Your site is saved in this browser.</p>
          <p>Profiles and sign-in will be available when accounts are connected.</p>
        </>
      )}
      {kind === "upgrade" && (
        <p>
          Plans and billing are not connected yet. There is no upgrade to purchase in this version.
        </p>
      )}
      {kind === "manage" && (
        <p>
          There is no signed-in account to manage yet. Use Export in the top bar to download your
          site files.
        </p>
      )}
      {kind === "share" && (
        <>
          <p>
            Shared links and collaboration are coming later, after accounts. This site has not been
            published or shared.
          </p>
          <p>Use Preview to test your site, or Export to download its files.</p>
          <Button onClick={() => useEditorStore.getState().setWorkspaceDialog("notes")}>
            Open personal notes
          </Button>
        </>
      )}
      {kind === "help" && (
        <>
          <p>
            Use Site for pages, Layers for sections and elements, Styles for site-wide design, and
            Library to add blocks.
          </p>
          <p>
            Click an element to inspect it. Double-click plain text to edit it on the canvas. Use
            Interact to try menus and other component behaviour.
          </p>
          <p>
            Ctrl/Cmd+Z undoes site edits. Scroll to move the canvas; Ctrl/Cmd+scroll zooms. Personal
            notes stay in this browser and are not exported.
          </p>
        </>
      )}
      <div hidden={kind !== "notes"}>
        <PersonalNotes key={project.id} projectId={project.id} />
      </div>
    </dialog>
  );
}

function PersonalNotes({ projectId }: { projectId: string }) {
  const [initial] = useState(() => {
    try {
      return { notes: parseNotes(localStorage.getItem(notesKey(projectId))), error: "" };
    } catch {
      return {
        notes: [] as PersonalNote[],
        error: "Saved notes could not be read. New notes will stay in this session only.",
      };
    }
  });
  const [notes, setNotes] = useState(initial.notes);
  const [draft, setDraft] = useState("");
  const [error, setError] = useState(initial.error);
  const save = (next: PersonalNote[]) => {
    setNotes(next);
    if (error) return;
    try {
      localStorage.setItem(notesKey(projectId), JSON.stringify(next));
    } catch {
      setError("Notes could not be saved in this browser. They will stay in this session only.");
    }
  };
  return (
    <>
      <p className={styles.localNotice}>
        Only you, in this browser. Notes are not shared, exported or included in site undo.
      </p>
      {error && <p role="status">{error}</p>}
      <form
        className={styles.noteForm}
        onSubmit={(e) => {
          e.preventDefault();
          if (!draft.trim() || notes.length >= MAX_NOTES) return;
          save([
            ...notes,
            { id: crypto.randomUUID(), text: draft.trim(), createdAt: new Date().toISOString() },
          ]);
          setDraft("");
        }}
      >
        <label htmlFor="personal-note">Add a note</label>
        <TextArea
          id="personal-note"
          value={draft}
          maxLength={MAX_NOTE_LENGTH}
          onChange={(e) => setDraft(e.target.value)}
          placeholder="Ideas, feedback or something to revisit…"
        />
        <Button
          type="submit"
          variant="primary"
          disabled={!draft.trim() || notes.length >= MAX_NOTES}
        >
          Save note
        </Button>
        {notes.length >= MAX_NOTES && <p>Remove a note before adding another (100 maximum).</p>}
      </form>
      <ul className={styles.notesList}>
        {notes.map((note) => (
          <li key={note.id}>
            <p>{note.text}</p>
            <div className={styles.noteFooter}>
              <time dateTime={note.createdAt}>{new Date(note.createdAt).toLocaleDateString()}</time>
              <Button
                icon
                variant="ghost"
                aria-label="Delete note"
                onClick={() => save(notes.filter((item) => item.id !== note.id))}
              >
                <Trash2 size={14} />
              </Button>
            </div>
          </li>
        ))}
      </ul>
      {!notes.length && <p>No notes yet.</p>}
    </>
  );
}
