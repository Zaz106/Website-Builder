import { LAYOUT_TOKENS, resolveSiteTheme, themeToCssVars, type SiteTheme } from "@/core/theme";
import type { CSSProperties, ReactNode } from "react";
import styles from "./renderer.module.css";

/**
 * The outer element of every rendered site. It is a size container, so blocks' container
 * queries and `cqi` units respond to the page width (the canvas viewport in the editor).
 */
export function SiteRoot({ theme, children }: { theme: SiteTheme; children: ReactNode }) {
  return (
    <div
      className={styles.site}
      data-site-root=""
      style={{ ...LAYOUT_TOKENS, ...themeToCssVars(resolveSiteTheme(theme)) } as CSSProperties}
    >
      {children}
    </div>
  );
}
