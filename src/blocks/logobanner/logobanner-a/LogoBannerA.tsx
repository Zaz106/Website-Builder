import React from "react";
import type { BlockComponentProps } from "@/core/blocks";
import { themeBg, themeBorder } from "@/blocks/_shared/styles";
import styles from "./LogoBannerA.module.css";
import layout from "@/blocks/_shared/layout.module.css";

const LogoBannerA = ({ content: ct, theme: globalStyles }: BlockComponentProps) => {
  const { colors, mode: theme, fonts } = globalStyles;

  const label = ct.label ?? "Trusted by leading companies";
  const count = 6;

  return (
    <div
      className={styles.section}
      style={{
        background: themeBg(theme),
        borderTop: `1px solid ${themeBorder(theme)}`,
        borderBottom: `1px solid ${themeBorder(theme)}`,
      }}
    >
      <div className={layout.inner}>
        <p
          className={styles.label}
          data-slot="eyebrow"
          style={{ color: colors.paragraph, fontFamily: fonts.body }}
        >
          {label}
        </p>
        <div className={styles.logos}>
          {Array.from({ length: count }).map((_, i) => {
            const name = ct[`logo${i + 1}`] ?? `Company ${i + 1}`;
            return (
              <div key={i} className={styles.logoItem}>
                <div
                  className={styles.logoPill}
                  data-slot="logo"
                  style={{
                    background: theme === "dark" ? "rgba(255,255,255,0.06)" : "rgba(0,0,0,0.04)",
                    border: `1px solid ${theme === "dark" ? "rgba(255,255,255,0.08)" : "rgba(0,0,0,0.07)"}`,
                    color: colors.paragraph,
                    fontFamily: fonts.heading,
                  }}
                >
                  {name}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

export default LogoBannerA;
