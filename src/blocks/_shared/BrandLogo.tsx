import type { ImageValue } from "@/core/blocks";
import styles from "./brandLogo.module.css";

export function BrandLogo({ image, text }: { image?: ImageValue; text: string }) {
  if (!image?.src) return <>{text}</>;
  return <img className={styles.image} src={image.src} alt={image.alt || text} />;
}
