import type { BlockComponentProps } from "@/core/blocks";
import ui from "@/blocks/_shared/ui.module.css";
import styles from "./HeroMedia.module.css";
import type { HeroMediaContent } from "./index";

export default function HeroMedia({ id, content, theme }: BlockComponentProps<HeroMediaContent>) {
  const { eyebrow, heading, body, primary, secondary, image, layout } = content;
  const headingId = `${id}-heading`;

  return (
    <section className={ui.section} aria-labelledby={headingId}>
      <div className={`${ui.container} ${styles.grid}`} data-layout={layout}>
        <div className={styles.copy}>
          {theme.showBadge && eyebrow && (
            <p className={ui.eyebrow} data-slot="eyebrow">
              {eyebrow}
            </p>
          )}
          <h1 id={headingId} className={`${ui.heading} ${styles.heading}`} data-slot="heading">
            {heading}
          </h1>
          {body && (
            <p className={ui.lead} data-slot="body">
              {body}
            </p>
          )}
          {(primary.label || secondary.label) && (
            <div className={ui.actions}>
              {primary.label && (
                <a
                  data-slot="primary"
                  className={`${ui.button} ${ui.primary}`}
                  href={primary.href || "#"}
                  {...(primary.newTab ? { target: "_blank", rel: "noreferrer" } : {})}
                >
                  {primary.label}
                </a>
              )}
              {secondary.label && (
                <a
                  data-slot="secondary"
                  className={`${ui.button} ${ui.secondary}`}
                  href={secondary.href || "#"}
                  {...(secondary.newTab ? { target: "_blank", rel: "noreferrer" } : {})}
                >
                  {secondary.label}
                </a>
              )}
            </div>
          )}
        </div>
        {image.src && (
          <div className={styles.media} data-slot="media">
            {/* eslint-disable-next-line @next/next/no-img-element -- blocks must stay framework-neutral */}
            <img src={image.src} alt={image.alt} className={styles.image} />
          </div>
        )}
      </div>
    </section>
  );
}
