import type { KeyboardEvent } from "react";

/**
 * Button semantics for elements that can't be a <button> because they contain rendered blocks,
 * which have buttons of their own (a <button> inside a <button> is invalid HTML).
 */
export function pressable(onPress: () => void, disabled = false) {
  return {
    role: "button" as const,
    tabIndex: disabled ? -1 : 0,
    "aria-disabled": disabled || undefined,
    onClick: disabled ? undefined : onPress,
    onKeyDown: (e: KeyboardEvent) => {
      if (disabled || e.target !== e.currentTarget) return;
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        onPress();
      }
    },
  };
}
