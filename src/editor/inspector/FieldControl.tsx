"use client";

import { registry } from "@/blocks/registry";
import {
  formatLinkTarget,
  parseLinkTarget,
  type FieldDef,
  type ImageValue,
  type LinkKind,
  type LinkTarget,
  type LinkValue,
  type RepeaterField,
  type ScalarField,
} from "@/core/blocks";
import type { Command } from "@/core/commands";
import { ArrowDown, ArrowUp, ChevronRight, Plus, Trash2 } from "lucide-react";
import { useId, useRef, useState } from "react";
import { useProjectStore } from "../store/projectStore";
import { ColorInput } from "../ui/ColorInput";
import { Button, Field, Segmented, TextArea, TextInput, Toggle } from "../ui/controls";
import { Select } from "../ui/Select";
import { ImageControl } from "./ImageControl";
import styles from "./inspector.module.css";

type Props<F extends FieldDef = FieldDef> = {
  field: F;
  value: unknown;
  /** `before`: commands to apply in the same undo step, ahead of the change (e.g. an upload) */
  onChange: (value: unknown, before?: Command[]) => void;
};

/** Renders the right editing control for a block field. New field kinds are added here. */
export function FieldControl({ field, value, onChange }: Props) {
  if (field.kind === "repeater")
    return <RepeaterControl field={field} value={value} onChange={onChange} />;
  return <ScalarControl field={field} value={value} onChange={onChange} />;
}

function ScalarControl({ field, value, onChange }: Props<ScalarField>) {
  const id = useId();

  switch (field.kind) {
    case "text":
      return (
        <Field label={field.label} htmlFor={id} help={field.help}>
          <TextInput
            id={id}
            value={String(value ?? "")}
            maxLength={field.maxLength}
            onChange={(e) => onChange(e.target.value)}
          />
        </Field>
      );
    case "textarea":
      return (
        <Field label={field.label} htmlFor={id} help={field.help}>
          <TextArea
            id={id}
            value={String(value ?? "")}
            maxLength={field.maxLength}
            onChange={(e) => onChange(e.target.value)}
          />
        </Field>
      );
    case "commaList":
      return (
        <Field label={field.label} htmlFor={id} help={field.help ?? "Separate items with commas"}>
          <TextInput
            id={id}
            value={String(value ?? "")}
            onChange={(e) => onChange(e.target.value)}
          />
        </Field>
      );
    case "list": {
      const items = Array.isArray(value) ? (value as string[]) : [];
      return (
        <Field label={field.label} htmlFor={id} help={field.help ?? "One item per line"}>
          <TextArea
            id={id}
            value={items.join("\n")}
            onChange={(e) => onChange(e.target.value.split("\n"))}
            onBlur={(e) =>
              onChange(
                e.target.value
                  .split("\n")
                  .map((s) => s.trim())
                  .filter(Boolean),
              )
            }
          />
        </Field>
      );
    }
    case "link":
      return (
        <LinkControl
          label={field.label}
          help={field.help}
          value={{ ...field.default, ...(value as LinkValue) }}
          onChange={onChange}
        />
      );
    case "richText":
      return (
        <RichTextControl
          id={id}
          label={field.label}
          help={field.help}
          multiline={field.multiline !== false}
          maxLength={field.maxLength}
          value={String(value ?? "")}
          onChange={onChange}
        />
      );
    case "image":
      return (
        <ImageControl
          field={field}
          value={{ ...field.default, ...(value as ImageValue) }}
          onChange={onChange}
        />
      );
    case "boolean":
      return (
        <div className={styles.toggleRow}>
          <span>{field.label}</span>
          <Toggle label={field.label} checked={!!value} onChange={onChange} />
        </div>
      );
    case "number":
      return (
        <Field label={field.label} htmlFor={id} help={field.help}>
          <TextInput
            id={id}
            type="number"
            min={field.min}
            max={field.max}
            step={field.step}
            value={Number(value ?? field.default)}
            onChange={(e) => e.target.value !== "" && onChange(Number(e.target.value))}
          />
        </Field>
      );
    case "select":
      // A few design options read better as a toggle group (like alignment in Figma).
      if (field.tab === "design" && field.options.length <= 4)
        return (
          <Field label={field.label} help={field.help}>
            <Segmented
              label={field.label}
              value={String(value)}
              options={field.options}
              onChange={onChange}
            />
          </Field>
        );
      return (
        <Field label={field.label} htmlFor={id} help={field.help}>
          <Select id={id} value={String(value)} options={field.options} onChange={onChange} />
        </Field>
      );
    case "color":
      return (
        <Field label={field.label} help={field.help}>
          <ColorInput label={field.label} value={String(value)} onChange={onChange} />
        </Field>
      );
  }
}

const LINK_KINDS: { value: LinkKind; label: string }[] = [
  { value: "page", label: "Page on this site" },
  { value: "external", label: "Web address" },
  { value: "email", label: "Email" },
  { value: "phone", label: "Phone" },
  { value: "none", label: "Nowhere" },
];

/** Where a link goes: a page (and section) of this site by reference, or an address. */
function LinkControl({
  label,
  help,
  value: link,
  onChange,
}: {
  label: string;
  help?: string;
  value: LinkValue;
  onChange: (value: LinkValue) => void;
}) {
  const pages = useProjectStore((s) => s.project?.pages ?? []);
  const assets = useProjectStore((s) => s.project?.assets);
  const target = parseLinkTarget(link.href);
  const setTarget = (next: LinkTarget) => onChange({ ...link, href: formatLinkTarget(next) });

  const changeKind = (kind: LinkKind) => {
    if (kind === target.kind) return;
    if (kind === "page") setTarget({ kind: "page", pageId: pages[0]?.id ?? "" });
    else if (kind === "external") setTarget({ kind: "external", url: "https://" });
    else if (kind === "email") setTarget({ kind: "email", address: "" });
    else if (kind === "phone") setTarget({ kind: "phone", number: "" });
    else setTarget({ kind: "none" });
  };

  const page = target.kind === "page" ? pages.find((p) => p.id === target.pageId) : undefined;

  return (
    <Field label={label} help={help}>
      <div className={styles.stack}>
        <Select
          aria-label={`${label} Library link`}
          value={link.href.startsWith("asset:") ? link.href.slice(6) : ""}
          options={[
            { value: "", label: "Or link a file / video" },
            ...Object.values(assets ?? {})
              .filter((a) => a.type !== "image")
              .map((a) => ({ value: a.id, label: a.filename })),
          ]}
          onChange={(id) => {
            if (id) onChange({ ...link, href: `asset:${id}`, newTab: false });
          }}
        />
        <TextInput
          aria-label={`${label} label`}
          placeholder="Label"
          value={link.label}
          onChange={(e) => onChange({ ...link, label: e.target.value })}
        />
        <Select
          aria-label={`${label} destination`}
          value={target.kind}
          options={LINK_KINDS}
          onChange={changeKind}
        />
        {target.kind === "page" && (
          <>
            <Select
              aria-label={`${label} page`}
              value={page ? page.id : ""}
              options={[
                ...(page ? [] : [{ value: "", label: "Deleted page — choose another" }]),
                ...pages.map((p) => ({
                  value: p.id,
                  label: p.name,
                  hint: p.slug ? `/${p.slug}` : "/",
                })),
              ]}
              onChange={(pageId) => pageId && setTarget({ kind: "page", pageId })}
            />
            {page && page.sections.length > 0 && (
              <Select
                aria-label={`${label} section`}
                value={target.sectionId ?? ""}
                options={[
                  { value: "", label: "Top of page" },
                  ...page.sections
                    .filter((s) => !s.hidden)
                    .map((s) => ({
                      value: s.id,
                      label: s.name ?? registry.get(s.variant)?.label ?? s.type,
                    })),
                ]}
                onChange={(sectionId) =>
                  setTarget({ kind: "page", pageId: page.id, sectionId: sectionId || undefined })
                }
              />
            )}
          </>
        )}
        {target.kind === "external" && (
          <TextInput
            aria-label={`${label} URL`}
            placeholder="https://…"
            value={target.url}
            onChange={(e) => setTarget({ kind: "external", url: e.target.value })}
          />
        )}
        {target.kind === "email" && (
          <TextInput
            aria-label={`${label} email address`}
            type="email"
            placeholder="hello@example.com"
            value={target.address}
            onChange={(e) => setTarget({ kind: "email", address: e.target.value })}
          />
        )}
        {target.kind === "phone" && (
          <TextInput
            aria-label={`${label} phone number`}
            type="tel"
            placeholder="+44 20 7946 0000"
            value={target.number}
            onChange={(e) => setTarget({ kind: "phone", number: e.target.value })}
          />
        )}
        {target.kind === "external" && (
          <label className={styles.inlineToggle}>
            <Toggle
              label="Open in new tab"
              checked={!!link.newTab}
              onChange={(newTab) => onChange({ ...link, newTab })}
            />
            Open in new tab
          </label>
        )}
      </div>
    </Field>
  );
}

const MARKS: { marker: string; label: string; title: string }[] = [
  { marker: "**", label: "B", title: "Bold" },
  { marker: "*", label: "I", title: "Italic" },
  { marker: "==", label: "A", title: "Accent colour" },
  { marker: "~~", label: "M", title: "Muted" },
];

/** Text with a few inline marks (bold, italic, accent, muted), written as light markdown. */
function RichTextControl({
  id,
  label,
  help,
  multiline,
  maxLength,
  value,
  onChange,
}: {
  id: string;
  label: string;
  help?: string;
  multiline: boolean;
  maxLength?: number;
  value: string;
  onChange: (value: string) => void;
}) {
  const ref = useRef<HTMLTextAreaElement & HTMLInputElement>(null);

  const wrap = (marker: string) => {
    const el = ref.current;
    if (!el) return;
    const start = el.selectionStart ?? value.length;
    const end = el.selectionEnd ?? value.length;
    const selected = value.slice(start, end) || "text";
    const next = `${value.slice(0, start)}${marker}${selected}${marker}${value.slice(end)}`;
    onChange(next);
    requestAnimationFrame(() => {
      el.focus();
      el.setSelectionRange(start + marker.length, start + marker.length + selected.length);
    });
  };

  const common = {
    id,
    ref,
    value,
    maxLength,
    onChange: (e: { target: { value: string } }) => onChange(e.target.value),
  };

  return (
    <Field
      label={label}
      htmlFor={id}
      help={help ?? "Select text and pick a style: bold, italic, accent or muted."}
      aside={
        <span className={styles.richToolbar}>
          {MARKS.map((m) => (
            <Button
              key={m.marker}
              size="small"
              icon
              variant="ghost"
              title={m.title}
              aria-label={m.title}
              onPointerDown={(e) => e.preventDefault()}
              onClick={() => wrap(m.marker)}
            >
              {m.label}
            </Button>
          ))}
        </span>
      }
    >
      {multiline ? <TextArea {...common} /> : <TextInput {...common} />}
    </Field>
  );
}

function RepeaterControl({ field, value, onChange }: Props<RepeaterField>) {
  const items = Array.isArray(value) ? (value as Record<string, unknown>[]) : [];
  const [open, setOpen] = useState<number | null>(null);
  const max = field.max ?? Infinity;
  const min = field.min ?? 0;

  const blank = () => ({
    _key: crypto.randomUUID(),
    ...Object.fromEntries(
      Object.entries(field.fields).map(([k, f]) => [k, structuredClone(f.default)]),
    ),
  });
  const update = (next: Record<string, unknown>[], before?: Command[]) => onChange(next, before);
  const move = (from: number, to: number) => {
    const next = [...items];
    const [item] = next.splice(from, 1);
    next.splice(to, 0, item);
    update(next);
    setOpen(to);
  };

  return (
    <Field
      label={field.label}
      help={field.help}
      aside={<span className={styles.count}>{items.length}</span>}
    >
      <div className={styles.repeater}>
        {items.map((item, index) => {
          const title =
            (field.itemTitle && String(item[field.itemTitle] ?? "")) || `Item ${index + 1}`;
          const expanded = open === index;
          return (
            <div key={String(item._key ?? index)} className={styles.repeaterItem}>
              <div className={styles.repeaterHeader}>
                <button
                  type="button"
                  className={styles.repeaterToggle}
                  aria-expanded={expanded}
                  onClick={() => setOpen(expanded ? null : index)}
                >
                  <ChevronRight
                    size={13}
                    className={styles.chevron}
                    data-open={expanded || undefined}
                  />
                  <span>{title}</span>
                </button>
                <Button
                  size="small"
                  icon
                  variant="ghost"
                  aria-label="Move up"
                  disabled={index === 0}
                  onClick={() => move(index, index - 1)}
                >
                  <ArrowUp size={12} />
                </Button>
                <Button
                  size="small"
                  icon
                  variant="ghost"
                  aria-label="Move down"
                  disabled={index === items.length - 1}
                  onClick={() => move(index, index + 1)}
                >
                  <ArrowDown size={12} />
                </Button>
                <Button
                  size="small"
                  icon
                  variant="danger"
                  aria-label="Remove"
                  disabled={items.length <= min}
                  onClick={() => {
                    update(items.filter((_, i) => i !== index));
                    setOpen(null);
                  }}
                >
                  <Trash2 size={12} />
                </Button>
              </div>
              {expanded && (
                <div className={styles.repeaterBody}>
                  {Object.entries(field.fields).map(([key, sub]) => (
                    <ScalarControl
                      key={key}
                      field={sub}
                      value={item[key]}
                      onChange={(v, before) =>
                        update(
                          items.map((it, i) => (i === index ? { ...it, [key]: v } : it)),
                          before,
                        )
                      }
                    />
                  ))}
                </div>
              )}
            </div>
          );
        })}
        <Button
          size="small"
          disabled={items.length >= max}
          onClick={() => {
            update([...items, blank()]);
            setOpen(items.length);
          }}
        >
          <Plus size={12} /> Add item
        </Button>
      </div>
    </Field>
  );
}
