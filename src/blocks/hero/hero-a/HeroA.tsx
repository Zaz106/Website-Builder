import React from "react";
import type { BlockComponentProps } from "@/core/blocks";
import { buttonStyles, ghostButtonStyles } from "@/blocks/_shared/styles";
import styles from "./HeroA.module.css";
import layout from "@/blocks/_shared/layout.module.css";

const HeroA = ({ content: ct, theme: globalStyles }: BlockComponentProps) => {
  const { colors, borderRadius, mode: theme, fonts } = globalStyles;

  const heading = ct.heading ?? "Build beautiful websites\nwithout the complexity";
  const subheading =
    ct.subheading ??
    "A modern, intuitive web builder that lets you bring your vision to life with zero friction.";
  const primaryBtn = ct.primaryBtn ?? "Start Building";
  const secondaryBtn = ct.secondaryBtn ?? "Learn More";

  const btn = buttonStyles(globalStyles);
  const ghost = ghostButtonStyles(theme, borderRadius);

  return (
    <div className={styles.hero} style={{ background: "var(--section-bg)" }}>
      <div className={layout.inner}>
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
        <div className={styles.buttons}>
          <div
            className={styles.btn}
            data-slot="primary"
            style={{ ...btn, fontFamily: fonts.body }}
          >
            {primaryBtn}
          </div>
          <div
            className={styles.btn}
            data-slot="secondary"
            style={{ ...ghost, fontFamily: fonts.body }}
          >
            {secondaryBtn}
          </div>
        </div>
      </div>
    </div>
  );
};

export default HeroA;
