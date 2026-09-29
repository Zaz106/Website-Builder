import React from "react";
import type { BlockComponentProps } from "@/core/blocks";
import type { SplitCtaContent } from "@/blocks/_shared/media";
import { RADIUS, RADIUS_CARD, contrastText } from "@/blocks/_shared/styles";
import layout from "@/blocks/_shared/layout.module.css";
import styles from "./SplitCTA.module.css";

/** Split CTA — image/visual left, content right. Inspired by Nuvra. */
const SplitCTA = ({ content: ct, theme: globalStyles }: BlockComponentProps<SplitCtaContent>) => {
  const { colors, borderRadius, buttonStyle, mode: theme, fonts } = globalStyles;
  const r = RADIUS[borderRadius];
  const cardR = RADIUS_CARD[borderRadius];

  const eyebrow = ct.eyebrow ?? "Why Us";
  const heading = ct.heading ?? "Solutions for Every Need";
  const f1Title = ct.feature1Title ?? "Fast Setup";
  const f1Desc = ct.feature1Desc ?? "Lorem ipsum dolor sit amet, consectetur adipiscing elit.";
  const f2Title = ct.feature2Title ?? "Reliable";
  const f2Desc = ct.feature2Desc ?? "Ut enim ad minim veniam, quis nostrud exercitation ullamco.";
  const primaryBtn = ct.primaryBtn ?? "Get Started";
  const secondaryBtn = ct.secondaryBtn ?? "Learn More";
  const image = ct.image;
  const imageUrl = image?.src ?? "";

  const bg = "var(--section-bg)";
  const headingColor = colors.primary;
  const textColor = colors.paragraph;
  const eyebrowColor = theme === "dark" ? "rgba(255,255,255,0.38)" : "rgba(0,0,0,0.4)";
  const dividerColor = theme === "dark" ? "rgba(255,255,255,0.08)" : "rgba(0,0,0,0.08)";
  const btnPrimaryBg = buttonStyle === "filled" ? colors.accent : "transparent";
  const btnPrimaryColor = buttonStyle === "filled" ? contrastText(colors.accent) : colors.accent;
  const btnPrimaryBorder = buttonStyle === "outlined" ? `1.5px solid ${colors.accent}` : "none";
  const btnSecondaryText = colors.primary;
  const btnSecondaryBorder = theme === "dark" ? "rgba(255,255,255,0.22)" : "rgba(0,0,0,0.2)";

  return (
    <div className={styles.section} style={{ background: bg }}>
      <div className={`${layout.inner} ${styles.container}`}>
        {/* Left: visual block */}
        <div
          className={styles.visual}
          data-slot="media"
          style={{
            borderRadius: cardR,
            background: imageUrl
              ? undefined
              : theme === "dark"
                ? "linear-gradient(135deg, #151515, #1e1e1e)"
                : "linear-gradient(135deg, #eee, #e0e0e0)",
            color: theme === "dark" ? "rgba(255,255,255,0.2)" : "rgba(0,0,0,0.25)",
            fontFamily: `"${fonts.body}", sans-serif`,
          }}
        >
          {imageUrl ? (
            // eslint-disable-next-line @next/next/no-img-element -- blocks must stay framework-neutral
            <img src={imageUrl} alt={image?.alt ?? ""} className={styles.image} />
          ) : (
            "Image Placeholder"
          )}
        </div>

        {/* Right: content */}
        <div className={styles.content}>
          {globalStyles.showBadge && (
            <p
              data-slot="eyebrow"
              style={{
                fontSize: 11,
                fontWeight: 600,
                letterSpacing: "0.06em",
                color: eyebrowColor,
                margin: "0 0 10px",
                fontFamily: `"${fonts.body}", sans-serif`,
              }}
            >
              {eyebrow}
            </p>
          )}

          <h2
            className={styles.heading}
            data-slot="heading"
            style={{
              fontWeight: 700,
              color: headingColor,
              lineHeight: 1.25,
              fontFamily: `"${fonts.heading}", sans-serif`,
            }}
          >
            {heading}
          </h2>

          {/* Feature list */}
          <div style={{ marginBottom: 30 }}>
            {[
              { title: f1Title, desc: f1Desc },
              { title: f2Title, desc: f2Desc },
            ].map(({ title, desc }, i) => (
              <div key={i}>
                {i > 0 && (
                  <div
                    style={{
                      borderTop: `1px solid ${dividerColor}`,
                      margin: "14px 0",
                    }}
                  />
                )}
                <p
                  data-slot="featureTitle"
                  style={{
                    fontSize: 13,
                    fontWeight: 600,
                    color: headingColor,
                    margin: "0 0 3px",
                    fontFamily: `"${fonts.body}", sans-serif`,
                  }}
                >
                  {title}
                </p>
                <p
                  data-slot="featureText"
                  style={{
                    fontSize: 13,
                    color: textColor,
                    margin: 0,
                    lineHeight: 1.6,
                    fontFamily: `"${fonts.body}", sans-serif`,
                  }}
                >
                  {desc}
                </p>
              </div>
            ))}
          </div>

          {/* Buttons */}
          <div className={styles.buttons}>
            <button
              data-slot="primary"
              style={{
                padding: "12px 28px",
                fontSize: 14,
                fontWeight: 500,
                borderRadius: r,
                border: btnPrimaryBorder,
                background: btnPrimaryBg,
                color: btnPrimaryColor,
                cursor: "pointer",
                fontFamily: `"${fonts.body}", sans-serif`,
              }}
            >
              {primaryBtn}
            </button>
            <button
              data-slot="secondary"
              style={{
                padding: "12px 28px",
                fontSize: 14,
                fontWeight: 500,
                borderRadius: r,
                border: `1.5px solid ${btnSecondaryBorder}`,
                background: "transparent",
                color: btnSecondaryText,
                cursor: "pointer",
                fontFamily: `"${fonts.body}", sans-serif`,
              }}
            >
              {secondaryBtn}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default SplitCTA;
