"use client";

import { useSyncExternalStore } from "react";
import { EDITOR_THEME_KEY, type EditorTheme, type EditorThemePreference } from "./preference";

const CHANGE_EVENT = "editor-theme-change";
const QUERY = "(prefers-color-scheme: dark)";

function apply(preference: EditorThemePreference) {
  const root = document.documentElement;
  root.dataset.editorPreference = preference;
  root.dataset.editorTheme =
    preference === "system" ? (window.matchMedia(QUERY).matches ? "dark" : "light") : preference;
}

function subscribe(onChange: () => void) {
  const media = window.matchMedia(QUERY);
  const systemChanged = () => {
    if (document.documentElement.dataset.editorPreference === "system") {
      apply("system");
      onChange();
    }
  };
  const storageChanged = (event: StorageEvent) => {
    if (event.key !== EDITOR_THEME_KEY && event.key !== null) return;
    apply(event.newValue === "light" || event.newValue === "dark" ? event.newValue : "system");
    onChange();
  };
  media.addEventListener("change", systemChanged);
  window.addEventListener("storage", storageChanged);
  window.addEventListener(CHANGE_EVENT, onChange);
  // Catch a system change between the head script and hydration.
  systemChanged();
  return () => {
    media.removeEventListener("change", systemChanged);
    window.removeEventListener("storage", storageChanged);
    window.removeEventListener(CHANGE_EVENT, onChange);
  };
}

const snapshot = (): EditorTheme =>
  document.documentElement.dataset.editorTheme === "dark" ? "dark" : "light";
const serverSnapshot = (): EditorTheme => "light";

export function setEditorTheme(preference: EditorThemePreference) {
  apply(preference);
  try {
    localStorage.setItem(EDITOR_THEME_KEY, preference);
  } catch {
    /* Session-only when storage is unavailable. */
  }
  window.dispatchEvent(new Event(CHANGE_EVENT));
}

export function useEditorTheme() {
  const theme = useSyncExternalStore(subscribe, snapshot, serverSnapshot);
  return { theme, toggle: () => setEditorTheme(theme === "dark" ? "light" : "dark") };
}
