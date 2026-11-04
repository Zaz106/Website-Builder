"use client";

import { Check, ChevronDown } from "lucide-react";
import {
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
  type ReactNode,
} from "react";
import { createPortal } from "react-dom";
import styles from "./ui.module.css";
import { usePresence } from "./usePresence";

export type SelectOption<T extends string = string> = {
  value: T;
  label: string;
  hint?: string;
  /** Applied to the option and, when selected, the trigger (e.g. a font preview) */
  style?: CSSProperties;
  icon?: ReactNode;
};

type Props<T extends string> = {
  value: T;
  options: readonly SelectOption<T>[];
  onChange: (value: T) => void;
  id?: string;
  "aria-label"?: string;
  /** `ghost` blends into toolbars (e.g. the preview bar) */
  variant?: "default" | "ghost";
  className?: string;
};

const LIST_MAX_HEIGHT = 320;
const GAP = 4;

type Position = {
  style: { left: number; width: number; top?: number; bottom?: number; maxHeight: number };
};

/** Listbox dropdown styled like the editor. Replaces native <select> everywhere in the UI. */
export function Select<T extends string>({
  value,
  options,
  onChange,
  id,
  "aria-label": ariaLabel,
  variant = "default",
  className,
}: Props<T>) {
  const [portalTarget, setPortalTarget] = useState<Element | null>(null);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const [position, setPosition] = useState<Position | null>(null);
  const presence = usePresence(open);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const anchorRef = useRef<DOMRect | null>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const typeahead = useRef({ text: "", at: 0 });
  const listId = useId();

  const selectedIndex = Math.max(
    0,
    options.findIndex((o) => o.value === value),
  );
  const selected = options[selectedIndex];

  const openList = () => {
    const trigger = triggerRef.current!;
    setPortalTarget(trigger.closest("dialog") ?? document.body);
    const r = trigger.getBoundingClientRect();
    anchorRef.current = r;
    const below = window.innerHeight - r.bottom - GAP - 8;
    const above = r.top - GAP - 8;
    const width = Math.max(r.width, 160);
    const left = Math.min(r.left, window.innerWidth - width - 8);
    setPosition({
      style:
        below >= Math.min(LIST_MAX_HEIGHT, 200) || below >= above
          ? { left, width, top: r.bottom + GAP, maxHeight: Math.min(LIST_MAX_HEIGHT, below) }
          : {
              left,
              width,
              bottom: window.innerHeight - r.top + GAP,
              maxHeight: Math.min(LIST_MAX_HEIGHT, above),
            },
    });
    setActive(selectedIndex);
    setOpen(true);
  };

  const close = (refocus = true) => {
    setOpen(false);
    if (refocus) triggerRef.current?.focus();
  };

  const choose = (index: number) => {
    const option = options[index];
    close();
    if (option && option.value !== value) onChange(option.value);
  };

  useLayoutEffect(() => {
    if (!open) return;
    listRef.current?.focus({ preventScroll: true });
    const list = listRef.current;
    const option = list?.querySelector<HTMLElement>(`[data-index="${selectedIndex}"]`);
    if (list && option)
      list.scrollTop = option.offsetTop - (list.clientHeight - option.offsetHeight) / 2;
    // Only when opening; `selectedIndex` doesn't change while the list is open.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      const target = e.target as Node;
      if (!listRef.current?.contains(target) && !triggerRef.current?.contains(target)) close(false);
    };
    const onScroll = (e: Event) => {
      if (listRef.current?.contains(e.target as Node)) return;
      const anchor = anchorRef.current;
      const current = triggerRef.current?.getBoundingClientRect();
      // A focus/click can queue a scroll notification before the menu opens.
      if (
        anchor &&
        current &&
        (Math.abs(current.top - anchor.top) > 1 || Math.abs(current.left - anchor.left) > 1)
      )
        close(false);
    };
    const onResize = () => close(false);
    window.addEventListener("pointerdown", onDown, true);
    window.addEventListener("scroll", onScroll, true);
    window.addEventListener("resize", onResize);
    return () => {
      window.removeEventListener("pointerdown", onDown, true);
      window.removeEventListener("scroll", onScroll, true);
      window.removeEventListener("resize", onResize);
    };
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const list = listRef.current;
    const option = list?.querySelector<HTMLElement>(`[data-index="${active}"]`);
    if (!list || !option) return;
    if (option.offsetTop < list.scrollTop) list.scrollTop = option.offsetTop;
    else if (option.offsetTop + option.offsetHeight > list.scrollTop + list.clientHeight)
      list.scrollTop = option.offsetTop + option.offsetHeight - list.clientHeight;
  }, [active, open]);

  const jumpTo = (key: string, now: number) => {
    const state = typeahead.current;
    state.text = now - state.at > 700 ? key : state.text + key;
    state.at = now;
    const match = options.findIndex((o) => o.label.toLowerCase().startsWith(state.text));
    if (match !== -1) setActive(match);
  };

  const onTriggerKey = (e: KeyboardEvent) => {
    if (["ArrowDown", "ArrowUp", "Enter", " "].includes(e.key)) {
      e.preventDefault();
      openList();
    }
  };

  const onListKey = (e: KeyboardEvent) => {
    const last = options.length - 1;
    switch (e.key) {
      case "ArrowDown":
        e.preventDefault();
        setActive((i) => Math.min(last, i + 1));
        break;
      case "ArrowUp":
        e.preventDefault();
        setActive((i) => Math.max(0, i - 1));
        break;
      case "Home":
        e.preventDefault();
        setActive(0);
        break;
      case "End":
        e.preventDefault();
        setActive(last);
        break;
      case "Enter":
      case " ":
        e.preventDefault();
        choose(active);
        break;
      case "Escape":
        e.preventDefault();
        e.stopPropagation();
        close();
        break;
      case "Tab":
        close(false);
        break;
      default:
        if (e.key.length === 1 && !e.metaKey && !e.ctrlKey)
          jumpTo(e.key.toLowerCase(), e.timeStamp);
    }
  };

  return (
    <>
      <button
        ref={triggerRef}
        id={id}
        type="button"
        className={`${styles.selectTrigger} ${variant === "ghost" ? styles.selectGhost : ""} ${className ?? ""}`}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={open ? listId : undefined}
        aria-label={ariaLabel}
        data-open={open || undefined}
        onClick={() => (open ? close() : openList())}
        onKeyDown={onTriggerKey}
      >
        {selected?.icon}
        <span className={styles.selectValue} style={selected?.style}>
          {selected?.label ?? ""}
        </span>
        <ChevronDown size={14} className={styles.selectChevron} aria-hidden="true" />
      </button>
      {presence.mounted &&
        position &&
        createPortal(
          <div
            ref={listRef}
            id={listId}
            role="listbox"
            tabIndex={-1}
            aria-label={ariaLabel}
            aria-activedescendant={`${listId}-${active}`}
            data-editor-portal=""
            data-placement={position.style.top === undefined ? "top" : "bottom"}
            data-closing={presence.closing || undefined}
            className={styles.selectList}
            style={position.style}
            onKeyDown={onListKey}
          >
            {options.map((option, index) => (
              <div
                key={option.value}
                id={`${listId}-${index}`}
                role="option"
                aria-selected={option.value === value}
                data-index={index}
                data-active={index === active || undefined}
                className={styles.selectOption}
                onPointerMove={() => index !== active && setActive(index)}
                onClick={() => choose(index)}
              >
                {option.icon}
                <span className={styles.selectOptionText}>
                  <span style={option.style}>{option.label}</span>
                  {option.hint && <span className={styles.selectHint}>{option.hint}</span>}
                </span>
                {option.value === value && <Check size={14} className={styles.selectCheck} />}
              </div>
            ))}
          </div>,
          portalTarget ?? document.body,
        )}
    </>
  );
}
