import React from "react";
import type { BlockComponentProps } from "@/core/blocks";
import { RADIUS_CARD, themeBg } from "@/blocks/_shared/styles";
import styles from "./GalleryA.module.css";
import layout from "@/blocks/_shared/layout.module.css";

const GalleryA = ({ content: ct, theme: globalStyles }: BlockComponentProps) => {
  const { colors, borderRadius, mode: theme, fonts } = globalStyles;

  const title = ct.title ?? "Our Work";
  const subtitle = ct.subtitle ?? "A selection of projects we\u2019re proud of.";
  const placeholders = Array.from({ length: 6 }, (_, i) => i);

  return (
    <div className={styles.section} style={{ background: themeBg(theme) }}>
      <div className={layout.inner}>
        <h2
          className={styles.title}
          data-slot="heading"
          style={{ color: colors.primary, fontFamily: fonts.heading }}
        >
          {title}
        </h2>
        <p
          className={styles.subtitle}
          data-slot="intro"
          style={{ color: colors.paragraph, fontFamily: fonts.body }}
        >
          {subtitle}
        </p>
        <div className={styles.grid}>
          {placeholders.map((i) => (
            <div
              key={i}
              className={styles.item}
              data-slot="image"
              style={{
                background:
                  theme === "dark"
                    ? "linear-gradient(135deg, #151515, #1a1a1a)"
                    : "linear-gradient(135deg, #eee, #e0e0e0)",
                borderRadius: RADIUS_CARD[borderRadius],
                color: colors.paragraph,
              }}
            >
              Project {i + 1}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default GalleryA;
