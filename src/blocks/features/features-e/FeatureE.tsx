import React from "react";
import type { BlockComponentProps } from "@/core/blocks";
import { RADIUS_CARD, contrastText } from "@/blocks/_shared/styles";
import layout from "@/blocks/_shared/layout.module.css";
import styles from "./FeatureE.module.css";

const FeatureSection = ({ content: ct, theme: globalStyles }: BlockComponentProps) => {
  const { colors, borderRadius, mode: theme, fonts, buttonStyle } = globalStyles;

  const heading = ct.heading ?? "We Blend Beauty\nAnd Functionality\nSeamlessly";
  const subtitle =
    ct.subtitle ??
    "Our user-friendly designs make navigating a breeze, ensuring visitors enjoy both seamless experiences and make.";
  const ctaText = ct.ctaText ?? "Get In Touch Now";
  const badge = ct.badge ?? "Our Approach";

  const isDark = theme === "dark";
  const bg = "var(--section-bg)";
  const headingColor = colors.primary;
  const textColor = colors.paragraph;
  const badgeBg = isDark ? "rgba(255,255,255,0.06)" : "rgba(0,0,0,0.05)";
  const showBadge = globalStyles.showBadge;

  const isFilled = buttonStyle === "filled";
  const btnStyle: React.CSSProperties = isFilled
    ? {
        background: colors.accent,
        color: contrastText(colors.accent),
        padding: "10px 22px",
        borderRadius: RADIUS_CARD[borderRadius],
        fontSize: 13,
        fontWeight: 600,
        border: "none",
        cursor: "pointer",
        fontFamily: fonts.body,
      }
    : {};

  return (
    <div className={styles.section} style={{ background: bg }}>
      <div className={`${layout.inner} ${styles.container}`}>
        {/* Left — content */}
        <div className={styles.content}>
          {showBadge && (
            <div
              className={styles.badge}
              data-slot="badge"
              style={{ background: badgeBg, color: colors.accent, fontFamily: fonts.body }}
            >
              <span className={styles.badgeDot} style={{ background: colors.accent }} />
              {badge}
            </div>
          )}
          <h2
            className={styles.heading}
            data-slot="heading"
            style={{ color: headingColor, fontFamily: fonts.heading, whiteSpace: "pre-line" }}
          >
            {heading}
          </h2>
          <p
            className={styles.subtitle}
            data-slot="intro"
            style={{ color: textColor, fontFamily: fonts.body }}
          >
            {subtitle}
          </p>

          {isFilled ? (
            <button data-slot="cta" style={btnStyle}>
              {ctaText}
            </button>
          ) : (
            <span
              className={styles.cta}
              data-slot="cta"
              style={{ color: headingColor, fontFamily: fonts.body }}
            >
              {ctaText}
              <span className={styles.ctaArrow}>→</span>
            </span>
          )}
        </div>

        {/* Right — image placeholder */}
        <div
          className={styles.imageWrap}
          data-slot="media"
          style={{
            background: isDark
              ? "linear-gradient(135deg, #151515, #1e1e1e)"
              : "linear-gradient(135deg, #eee, #e0e0e0)",
            borderRadius: RADIUS_CARD[borderRadius],
            color: textColor,
            fontSize: 14,
            fontFamily: fonts.body,
          }}
        >
          Image Placeholder
        </div>
      </div>
    </div>
  );
};

export default FeatureSection;
