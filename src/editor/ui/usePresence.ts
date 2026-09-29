import { useEffect, useState } from "react";

/** Matches the exit animations in the editor stylesheets. */
export const EXIT_MS = 110;

/**
 * Keeps a popover mounted for its exit animation after `open` turns false.
 * Render while `mounted`; set `data-closing` while `closing` so CSS can play the exit.
 */
export function usePresence(open: boolean, duration = EXIT_MS) {
  const [mounted, setMounted] = useState(open);
  if (open && !mounted) setMounted(true);

  useEffect(() => {
    if (open) return;
    const timer = setTimeout(() => setMounted(false), duration);
    return () => clearTimeout(timer);
  }, [open, duration]);

  return { mounted: open || mounted, closing: !open && mounted };
}

/** The last non-null value, so content stays on screen while it animates out. */
export function useLatest<T>(value: T | null): T | null {
  const [latest, setLatest] = useState(value);
  if (value !== null && value !== latest) setLatest(value);
  return value ?? latest;
}
