/** Editor preference only: never part of a ProjectDocument or an export. */
export const EDITOR_THEME_KEY = "builder:editor-theme";
export type EditorTheme = "light" | "dark";
export type EditorThemePreference = "system" | EditorTheme;

/** Runs in the document head, before paint; no user content is interpolated. */
export const editorThemeScript = `(()=>{let p="system";try{const s=localStorage.getItem("${EDITOR_THEME_KEY}");if(s==="light"||s==="dark")p=s}catch{}const d=document.documentElement;d.dataset.editorPreference=p;d.dataset.editorTheme=p==="system"?(matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light"):p})()`;
