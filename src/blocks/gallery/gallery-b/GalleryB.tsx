import React from "react";
import type { BlockComponentProps } from "@/core/blocks";
import { RADIUS_CARD } from "@/blocks/_shared/styles";
import styles from "./GalleryB.module.css";
import layout from "@/blocks/_shared/layout.module.css";

const GalleryB = ({ content: ct, theme: globalStyles }: BlockComponentProps) => {
  const { colors, borderRadius, mode: theme, fonts } = globalStyles;

  const title = ct.title ?? "Selected Work";
  const projects = [
    { title: ct.item1Title ?? "Brand Refresh", category: ct.item1Cat ?? "Branding" },
    { title: ct.item2Title ?? "Mobile App", category: ct.item2Cat ?? "Development" },
    { title: ct.item3Title ?? "E-Commerce", category: ct.item3Cat ?? "Web Design" },
    { title: ct.item4Title ?? "Dashboard", category: ct.item4Cat ?? "UI/UX" },
  ];

  const bg = "var(--section-bg)";

  return (
    <div className={styles.section} style={{ background: bg }}>
      <div className={layout.inner}>
        <h2
          className={styles.title}
          data-slot="heading"
          style={{ color: colors.primary, fontFamily: fonts.heading }}
        >
          {title}
        </h2>
        <div className={styles.grid}>
          {projects.map((p, i) => (
            <div
              key={p.title}
              className={styles.item}
              data-slot="image"
              style={{
                aspectRatio: i % 3 === 0 ? "16/10" : "4/3",
                background:
                  theme === "dark"
                    ? "linear-gradient(135deg, #1a1a1a, #222)"
                    : "linear-gradient(135deg, #e8e8e8, #ddd)",
                borderRadius: RADIUS_CARD[borderRadius],
              }}
            >
              <div>
                <div
                  className={styles.category}
                  data-slot="category"
                  style={{ color: colors.accent, fontFamily: fonts.body }}
                >
                  {p.category}
                </div>
                <div
                  className={styles.itemTitle}
                  data-slot="itemTitle"
                  style={{ color: colors.primary, fontFamily: fonts.heading }}
                >
                  {p.title}
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default GalleryB;
