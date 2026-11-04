import type { BlockComponentProps } from "@/core/blocks";
import ui from "@/blocks/_shared/ui.module.css";
import styles from "./HeroMedia.module.css";
import type { HeroMediaContent } from "./index";

export default function HeroMedia({ id, content, theme }: BlockComponentProps<HeroMediaContent>) {
  const {
    eyebrow,
    showEyebrow,
    heading,
    body,
    showBody,
    primary,
    secondary,
    showSecondary,
    image,
    showImage,
    layout,
  } = content;
  const headingId = `${id}-heading`;

  return (
    <section className={ui.section} aria-labelledby={headingId}>
      <div className={`${ui.container} ${styles.grid}`} data-layout={layout}>
        <div className={styles.copy}>
          {theme.showBadge && showEyebrow && eyebrow && (
            <p className={ui.eyebrow} data-slot="eyebrow">
              {eyebrow}
            </p>
          )}
          <h1 id={headingId} className={`${ui.heading} ${styles.heading}`} data-slot="heading">
            {heading}
          </h1>
          {showBody && body && (
            <p className={ui.lead} data-slot="body">
              {body}
            </p>
          )}
          {(primary.label || (showSecondary && secondary.label)) && (
            <div className={ui.actions}>
              {primary.label && (
                <a
                  data-slot="primary"
                  className={`${ui.button} ${ui.primary}`}
                  href={primary.href || "#"}
                  download={primary.download}
                  {...(primary.newTab ? { target: "_blank", rel: "noreferrer" } : {})}
                >
                  {primary.label}
                </a>
              )}
              {showSecondary && secondary.label && (
                <a
                  data-slot="secondary"
                  className={`${ui.button} ${ui.secondary}`}
                  href={secondary.href || "#"}
                  download={secondary.download}
                  {...(secondary.newTab ? { target: "_blank", rel: "noreferrer" } : {})}
                >
                  {secondary.label}
                </a>
              )}
            </div>
          )}
        </div>
        {showImage && image.src && (
          <div className={styles.media} data-slot="media">
            <img src={image.src} alt={image.alt} className={styles.image} />
          </div>
        )}
      </div>
    </section>
  );
}
