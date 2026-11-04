"use client";

import { hexToHsv, hsvToHex, isHexColor } from "@/core/theme";
import {
  useEffect,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
  type RefObject,
} from "react";
import { createPortal } from "react-dom";
import styles from "./ui.module.css";
import { useLatest, usePresence } from "./usePresence";

type Props = {
  value: string;
  onChange: (hex: string) => void;
  label: string;
};

/** Swatch button that opens an HSV picker. Always emits #rrggbb. */
export function ColorInput({ value, onChange, label }: Props) {
  const [portalTarget, setPortalTarget] = useState<Element | null>(null);
  const [anchor, setAnchor] = useState<DOMRect | null>(null);
  const shownAnchor = useLatest(anchor);
  const presence = usePresence(anchor !== null);
  const buttonRef = useRef<HTMLButtonElement>(null);

  return (
    <>
      <button
        ref={buttonRef}
        type="button"
        className={styles.swatchButton}
        aria-label={`${label}: ${value}`}
        aria-expanded={anchor !== null}
        onClick={() => {
          setPortalTarget(
            buttonRef.current!.closest("dialog") ??
              document.querySelector(".editor-root") ??
              document.body,
          );
          setAnchor(anchor ? null : buttonRef.current!.getBoundingClientRect());
        }}
      >
        <span className={styles.swatch} style={{ background: value }} />
        {value}
      </button>
      {presence.mounted &&
        shownAnchor &&
        createPortal(
          <Picker
            value={value}
            anchor={shownAnchor}
            closing={presence.closing}
            trigger={buttonRef}
            onChange={onChange}
            onClose={() => setAnchor(null)}
          />,
          portalTarget ?? document.body,
        )}
    </>
  );
}

function Picker({
  value,
  anchor,
  closing,
  trigger,
  onChange,
  onClose,
}: {
  value: string;
  anchor: DOMRect;
  closing: boolean;
  /** The swatch toggles the picker itself; an outside-click close would immediately reopen it */
  trigger: RefObject<HTMLButtonElement | null>;
  onChange: (hex: string) => void;
  onClose: () => void;
}) {
  const [hsv, setHsv] = useState(() => hexToHsv(value));
  const [draft, setDraft] = useState(value);
  const ref = useRef<HTMLDivElement>(null);
  const [h, s, v] = hsv;

  useEffect(() => {
    if (closing) return;
    const onDown = (e: PointerEvent) => {
      const target = e.target as Node;
      if (!ref.current?.contains(target) && !trigger.current?.contains(target)) onClose();
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        e.stopImmediatePropagation();
        onClose();
        trigger.current?.focus();
      }
    };
    window.addEventListener("pointerdown", onDown, true);
    window.addEventListener("keydown", onKey, true);
    return () => {
      window.removeEventListener("pointerdown", onDown, true);
      window.removeEventListener("keydown", onKey, true);
    };
  }, [closing, onClose, trigger]);

  const commit = (next: [number, number, number]) => {
    setHsv(next);
    const hex = hsvToHex(...next);
    setDraft(hex);
    onChange(hex);
  };

  const drag =
    (apply: (x: number, y: number) => void) => (e: ReactPointerEvent<HTMLDivElement>) => {
      const el = e.currentTarget;
      el.setPointerCapture(e.pointerId);
      const update = (clientX: number, clientY: number) => {
        const r = el.getBoundingClientRect();
        apply(
          Math.min(1, Math.max(0, (clientX - r.left) / r.width)),
          Math.min(1, Math.max(0, (clientY - r.top) / r.height)),
        );
      };
      update(e.clientX, e.clientY);
      const move = (ev: PointerEvent) => update(ev.clientX, ev.clientY);
      const up = () => {
        el.removeEventListener("pointermove", move);
        el.removeEventListener("pointerup", up);
      };
      el.addEventListener("pointermove", move);
      el.addEventListener("pointerup", up);
    };

  const width = 232;
  const left = Math.min(anchor.left, window.innerWidth - width - 12);
  const top = Math.min(anchor.bottom + 6, window.innerHeight - 260);

  return (
    <div
      ref={ref}
      className={styles.picker}
      style={{ left, top }}
      data-closing={closing || undefined}
    >
      <div
        className={styles.pickerField}
        style={{
          background: `linear-gradient(to top, #000, transparent), linear-gradient(to right, #fff, ${hsvToHex(h, 1, 1)})`,
        }}
        onPointerDown={drag((x, y) => commit([h, x, 1 - y]))}
      >
        <span
          className={styles.pickerThumb}
          style={{ left: `${s * 100}%`, top: `${(1 - v) * 100}%` }}
        />
      </div>
      <div
        className={styles.pickerHue}
        onPointerDown={drag((x) => commit([Math.round(x * 360), s, v]))}
      >
        <span className={styles.pickerThumb} style={{ left: `${(h / 360) * 100}%` }} />
      </div>
      <div className={styles.pickerRow}>
        <span className={styles.swatch} style={{ background: draft }} />
        <input
          className={styles.input}
          value={draft}
          spellCheck={false}
          aria-label="Hex colour"
          onChange={(e) => {
            const next = e.target.value.startsWith("#") ? e.target.value : `#${e.target.value}`;
            setDraft(next);
            if (isHexColor(next)) {
              setHsv(hexToHsv(next));
              onChange(next.toLowerCase());
            }
          }}
        />
      </div>
    </div>
  );
}
