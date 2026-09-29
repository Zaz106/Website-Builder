import type { BlockComponentProps } from "@/core/blocks";
import ui from "@/blocks/_shared/ui.module.css";
import styles from "./FeaturesCards.module.css";
import type { FeaturesCardsContent } from "./index";

export default function FeaturesCards({
  id,
  content,
  theme,
}: BlockComponentProps<FeaturesCardsContent>) {
  const { eyebrow, heading, intro, columns, items } = content;
  const headingId = `${id}-heading`;

  return (
    <section className={ui.section} aria-labelledby={headingId}>
      <div className={ui.container}>
        <header className={styles.header}>
          {theme.showBadge && eyebrow && (
            <p className={ui.eyebrow} data-slot="eyebrow">
              {eyebrow}
            </p>
          )}
          <h2 id={headingId} className={`${ui.heading} ${styles.heading}`} data-slot="heading">
            {heading}
          </h2>
          {intro && (
            <p className={ui.lead} data-slot="intro">
              {intro}
            </p>
          )}
        </header>
        <ul className={styles.grid} data-columns={columns}>
          {items.map((item, index) => (
            <li key={item._key ?? index} data-item-key={item._key} className={styles.card} data-slot="card">
              <span className={styles.index} aria-hidden="true">
                {String(index + 1).padStart(2, "0")}
              </span>
              <h3 className={styles.title} data-slot="cardTitle">
                {item.title}
              </h3>
              <p className={styles.description} data-slot="cardText">
                {item.description}
              </p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
