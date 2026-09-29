"use client";

import { registry } from "@/blocks/registry";
import { buildEditContext, MAX_EDIT_PROMPT } from "@/core/ai";
import type { Command } from "@/core/commands";
import { Loader2, Sparkles, X } from "lucide-react";
import { useState } from "react";
import { useActivePage } from "../hooks";
import { useEditorStore } from "../store/editorStore";
import { dispatch, useProjectStore } from "../store/projectStore";
import { Button, Segmented, TextArea } from "../ui/controls";
import styles from "./ai.module.css";
import { applicableCommands } from "./applicable";

type Mode = "edit" | "fill";

const MODES = {
  edit: {
    title: "Edit with AI",
    description:
      "Say what to change on this page or across the site: rewrite a section, swap a layout, add a pricing section, try a darker look. Changes are ordinary edits you can undo in one step.",
    placeholder:
      "e.g. Make the hero punchier, link its button to the contact page, and add an FAQ before the footer",
    max: MAX_EDIT_PROMPT,
    min: 4,
    busy: "Editing…",
    action: "Apply",
  },
  fill: {
    title: "Fill copy with AI",
    description:
      "Describe the business. The AI rewrites the text in every section on this page; layout and styling stay as they are.",
    placeholder:
      "e.g. A family-run bakery in Leeds known for sourdough and custom celebration cakes…",
    max: 600,
    min: 10,
    busy: "Writing…",
    action: "Generate",
  },
} as const;

async function post(url: string, body: unknown) {
  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error ?? `Request failed (${res.status})`);
  return data;
}

/**
 * Sends a request to an AI route and applies what comes back as ordinary commands, one undo
 * step. The AI never writes code: "edit" returns commands, "fill" returns field content.
 */
export function AiDialog() {
  const open = useEditorStore((s) => s.aiDialogOpen);
  const busy = useEditorStore((s) => s.aiBusy);
  const page = useActivePage();
  const [mode, setMode] = useState<Mode>("edit");
  const [prompt, setPrompt] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [honeypot, setHoneypot] = useState("");

  if (!open) return null;
  const copy = MODES[mode];
  const ready = !busy && prompt.trim().length >= copy.min;
  const close = () => !busy && useEditorStore.getState().setAiDialogOpen(false);

  const runEdit = async () => {
    const project = useProjectStore.getState().project!;
    const data = await post("/api/ai-edit", {
      prompt,
      hp: honeypot,
      context: buildEditContext(project, page.id, registry),
    });
    const summary = typeof data.summary === "string" ? data.summary : "";
    const { commands, rejected } = applicableCommands(
      useProjectStore.getState().project!,
      data.commands,
    );
    if (commands.length === 0) {
      throw new Error(summary || "The AI didn't suggest any changes it could make.");
    }
    dispatch(commands);
    const skipped = rejected ? ` (${rejected} suggestion${rejected === 1 ? "" : "s"} skipped)` : "";
    return `${summary || `Made ${commands.length} changes.`}${skipped} Press Ctrl+Z to undo.`;
  };

  const runFill = async () => {
    const data = await post("/api/ai-content", {
      prompt,
      hp: honeypot,
      sections: page.sections.map((s) => ({ id: s.id, variant: s.variant })),
    });
    const content = (data.content ?? {}) as Record<string, Record<string, unknown>>;
    const commands: Command[] = Object.entries(content)
      .filter(([id]) => page.sections.some((s) => s.id === id))
      .map(([sectionId, props]) => ({ type: "section.updateProps", sectionId, props }));
    if (commands.length === 0) throw new Error("The AI didn't return any usable content.");
    dispatch(commands);
    return `Filled ${commands.length} sections. Press Ctrl+Z to undo.`;
  };

  const submit = async () => {
    const { setAiBusy, setAiDialogOpen, showToast } = useEditorStore.getState();
    setError(null);
    setAiBusy(true);
    try {
      const message = mode === "edit" ? await runEdit() : await runFill();
      setAiDialogOpen(false);
      setPrompt("");
      showToast(message);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setAiBusy(false);
    }
  };

  return (
    <div className={styles.overlay} onPointerDown={(e) => e.target === e.currentTarget && close()}>
      <div className={styles.dialog} role="dialog" aria-modal="true" aria-labelledby="ai-title">
        <div className={styles.header}>
          <h2 id="ai-title">
            <Sparkles size={16} /> {copy.title}
          </h2>
          <Button icon variant="ghost" aria-label="Close" onClick={close}>
            <X size={16} />
          </Button>
        </div>
        <div className={styles.modes}>
          <Segmented
            label="AI mode"
            value={mode}
            onChange={(m) => {
              setMode(m);
              setError(null);
            }}
            options={[
              { value: "edit", label: "Edit site" },
              { value: "fill", label: `Fill “${page.name}”` },
            ]}
          />
        </div>
        <p className={styles.description}>{copy.description}</p>
        <TextArea
          className={styles.prompt}
          autoFocus
          value={prompt}
          maxLength={copy.max}
          placeholder={copy.placeholder}
          onChange={(e) => setPrompt(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && (e.metaKey || e.ctrlKey) && ready && submit()}
        />
        <input
          className={styles.honeypot}
          tabIndex={-1}
          autoComplete="off"
          aria-hidden="true"
          value={honeypot}
          onChange={(e) => setHoneypot(e.target.value)}
        />
        {error && <p className={styles.error}>{error}</p>}
        <div className={styles.footer}>
          <span>
            {prompt.length}/{copy.max}
          </span>
          <Button variant="primary" disabled={!ready} onClick={submit}>
            {busy ? <Loader2 size={14} className="editor-spin" /> : <Sparkles size={14} />}
            {busy ? copy.busy : copy.action}
          </Button>
        </div>
      </div>
    </div>
  );
}
