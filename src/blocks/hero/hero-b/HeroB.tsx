import React from "react";
import type { BlockComponentProps } from "@/core/blocks";
import { RADIUS_CARD, buttonStyles } from "@/blocks/_shared/styles";
import styles from "./HeroB.module.css";
import layout from "@/blocks/_shared/layout.module.css";

const HeroB = ({ content: ct, theme: globalStyles }: BlockComponentProps) => {
  const { colors, borderRadius, mode: theme, fonts } = globalStyles;

  const label = ct.label ?? "Welcome";
  const heading = ct.heading ?? "We craft digital\nexperiences that matter";
  const subheading =
    ct.subheading ??
    "Strategy, design and technology \u2014 fused into seamless products people love to use.";
  const primaryBtn = ct.primaryBtn ?? "View Our Work";

  const btn = buttonStyles(globalStyles);

  return (
    <div className={styles.hero} style={{ background: "var(--section-bg)" }}>
      <div className={`${layout.inner} ${styles.inner}`}>
        <div className={styles.content}>
          <div
            className={styles.label}
            data-slot="eyebrow"
            style={{ color: colors.accent, fontFamily: fonts.body }}
          >
            {label}
          </div>
          <h1
            className={styles.heading}
            data-slot="heading"
            style={{ color: colors.primary, fontFamily: fonts.heading }}
          >
            {heading}
          </h1>
          <p
            className={styles.subheading}
            data-slot="body"
            style={{ color: colors.paragraph, fontFamily: fonts.body }}
          >
            {subheading}
          </p>
          <div
            className={styles.btn}
            data-slot="primary"
            style={{ ...btn, fontFamily: fonts.body }}
          >
            {primaryBtn}
          </div>
        </div>
        <div
          className={styles.image}
          data-slot="media"
          style={{
            background:
              theme === "dark"
                ? "linear-gradient(135deg, #151515, #1e1e1e)"
                : "linear-gradient(135deg, #eee, #e0e0e0)",
            borderRadius: RADIUS_CARD[borderRadius],
            color: colors.paragraph,
          }}
        >
          Image Placeholder
        </div>
      </div>
    </div>
  );
};

export default HeroB;
