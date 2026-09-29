import { Monitor } from "lucide-react";
import styles from "./shell.module.css";

/** Shown instead of the editor on screens narrower than 1024px (see shell.module.css). */
export function DesktopGate() {
  return (
    <div className={styles.gate}>
      <Monitor size={32} strokeWidth={1.5} />
      <h1>The builder needs a bigger screen</h1>
      <p>Open this page on a laptop or desktop (at least 1024px wide) to edit your site.</p>
    </div>
  );
}
