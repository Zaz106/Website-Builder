"use client";

import { useRef, type PointerEvent } from "react";
import styles from "./inspector.module.css";

/**
 * Click or drag on the picture to choose the part that stays in view when it's cropped.
 * Without a picture it's a plain pad with the same coordinates.
 */
export function FocalPoint({
  value,
  src,
  label,
  onChange,
}: {
  value: [number, number];
  src?: string;
  label: string;
  onChange: (value: [number, number]) => void;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [x, y] = value;

  const pick = (e: PointerEvent) => {
    const rect = ref.current?.getBoundingClientRect();
    if (!rect?.width || !rect.height) return;
    const clamp = (n: number) => Math.round(Math.min(100, Math.max(0, n)));
    onChange([
      clamp(((e.clientX - rect.left) / rect.width) * 100),
      clamp(((e.clientY - rect.top) / rect.height) * 100),
    ]);
  };

  return (
    <div
      ref={ref}
      className={styles.focal}
      data-empty={!src || undefined}
      role="slider"
      tabIndex={0}
      aria-label={label}
      aria-valuenow={x}
      aria-valuetext={`${x}% across, ${y}% down`}
      onPointerDown={(e) => {
        e.currentTarget.setPointerCapture(e.pointerId);
        pick(e);
      }}
      onPointerMove={(e) => {
        if (e.currentTarget.hasPointerCapture(e.pointerId)) pick(e);
      }}
      onKeyDown={(e) => {
        const step = e.shiftKey ? 10 : 1;
        const moves: Record<string, [number, number]> = {
          ArrowLeft: [-step, 0],
          ArrowRight: [step, 0],
          ArrowUp: [0, -step],
          ArrowDown: [0, step],
        };
        const move = moves[e.key];
        if (!move) return;
        e.preventDefault();
        const clamp = (n: number) => Math.min(100, Math.max(0, n));
        onChange([clamp(x + move[0]), clamp(y + move[1])]);
      }}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {src && <img src={src} alt="" draggable={false} />}
      <span className={styles.focalDot} style={{ left: `${x}%`, top: `${y}%` }} aria-hidden="true" />
    </div>
  );
}
