"use client";

import { useEffect, useRef, useState } from "react";
import { Check, X } from "lucide-react";
import { dispatch, useProjectStore } from "../store/projectStore";
import { useEditorStore } from "../store/editorStore";
import { Button, TextArea } from "../ui/controls";
import { inlineCommand, inlineField, type TextTarget } from "./inlineText";
import styles from "./canvas.module.css";

export type InlineEdit = {
  target: TextTarget;
  initial: NonNullable<ReturnType<typeof inlineField>>;
  left: number;
  top: number;
};

export function InlineTextEditor({ edit, close }: { edit: InlineEdit; close: () => void }) {
  const [text, setText] = useState(edit.initial.text);
  const form = useRef<HTMLFormElement>(null);
  useEffect(() => {
    const input = form.current?.querySelector("textarea");
    input?.focus();
    input?.select();
  }, []);
  const save = () => {
    if (text === edit.initial.text) return close();
    const project = useProjectStore.getState().project;
    const command = project && inlineCommand(project, edit.target, edit.initial, text);
    if (!command) {
      useEditorStore
        .getState()
        .showToast("This text changed elsewhere. Select it again before editing.");
      close();
      return;
    }
    if (dispatch(command)) close();
  };
  const field = edit.initial.field;
  return (
    <form
      ref={form}
      className={styles.inlineEditor}
      data-editor-overlay=""
      style={{ left: edit.left, top: edit.top }}
      aria-label="Edit canvas text"
      onPointerDown={(e) => e.stopPropagation()}
      onSubmit={(e) => {
        e.preventDefault();
        save();
      }}
      onKeyDown={(e) => {
        e.stopPropagation();
        if (e.key === "Escape") {
          e.preventDefault();
          close();
        }
        if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) {
          e.preventDefault();
          save();
        }
      }}
    >
      <label htmlFor="canvas-text">{field.label}</label>
      <TextArea
        id="canvas-text"
        value={text}
        maxLength={"maxLength" in field ? field.maxLength : undefined}
        onChange={(e) => setText(e.target.value)}
      />
      <div>
        <span>Ctrl/⌘ + Enter to save</span>
        <Button icon aria-label="Cancel text edit" onClick={close}>
          <X size={14} />
        </Button>
        <Button icon type="submit" variant="primary" aria-label="Save text">
          <Check size={14} />
        </Button>
      </div>
    </form>
  );
}
