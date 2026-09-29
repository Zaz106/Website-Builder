import { useState } from "react";

/**
 * Local editing state for a value that's committed on blur. Resets whenever the committed
 * value changes underneath it (undo, AI fill, another panel).
 */
export function useDraft(value: string) {
  const [draft, setDraft] = useState(value);
  const [committed, setCommitted] = useState(value);
  if (committed !== value) {
    setCommitted(value);
    setDraft(value);
  }
  return [draft, setDraft] as const;
}
