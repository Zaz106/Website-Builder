import React from "react";
import type { BlockComponentProps } from "@/core/blocks";
import { RADIUS_CARD, themeBg, themeCardBg, themeBorder } from "@/blocks/_shared/styles";
import styles from "./FeatureA.module.css";
import layout from "@/blocks/_shared/layout.module.css";

const FeatureA = ({ content: ct, theme: globalStyles }: BlockComponentProps) => {
  const { colors, borderRadius, mode: theme, fonts } = globalStyles;

  const title = ct.title ?? "Features";
  const subtitle = ct.subtitle ?? "Everything you need to build a standout website.";
  const features = [
    {
      title: ct.card1Title ?? "Lightning Fast",
      desc: ct.card1Desc ?? "Optimised performance out of the box with near-instant load times.",
    },
    {
      title: ct.card2Title ?? "Pixel Perfect",
      desc: ct.card2Desc ?? "Every element is crafted to be crisp and precise on any screen size.",
    },
    {
      title: ct.card3Title ?? "Fully Responsive",
      desc: ct.card3Desc ?? "Layouts that automatically adapt to any device or viewport.",
    },
  ];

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
          {features.map((f) => (
            <div
              key={f.title}
              className={styles.card}
              data-slot="card"
              style={{
                background: themeCardBg(theme),
                borderRadius: RADIUS_CARD[borderRadius],
                border: `1px solid ${themeBorder(theme)}`,
              }}
            >
              <div
                className={styles.icon}
                style={{ borderRadius: RADIUS_CARD[borderRadius], background: colors.accent }}
              />
              <h3
                className={styles.cardTitle}
                data-slot="cardTitle"
                style={{ color: colors.primary, fontFamily: fonts.heading }}
              >
                {f.title}
              </h3>
              <p
                className={styles.cardDesc}
                data-slot="cardText"
                style={{ color: colors.paragraph, fontFamily: fonts.body }}
              >
                {f.desc}
              </p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default FeatureA;
