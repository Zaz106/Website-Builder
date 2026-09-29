import React from "react";
import type { BlockComponentProps } from "@/core/blocks";
import { RADIUS_CARD, themeCardBg, themeBorder } from "@/blocks/_shared/styles";
import styles from "./TestimonialsA.module.css";
import layout from "@/blocks/_shared/layout.module.css";

const TestimonialsA = ({ content: ct, theme: globalStyles }: BlockComponentProps) => {
  const { colors, borderRadius, mode: theme, fonts } = globalStyles;

  const title = ct.title ?? "What people are saying";
  const testimonials = [
    {
      name: ct.author1 ?? "Alex Chen",
      role: ct.role1 ?? "Founder, Pixel Co",
      quote: ct.quote1 ?? "This builder completely transformed how we approach our web presence.",
    },
    {
      name: ct.author2 ?? "Sarah Kim",
      role: ct.role2 ?? "Designer, Studio M",
      quote:
        ct.quote2 ?? "The attention to detail is remarkable. Best tool I\u2019ve used in years.",
    },
    {
      name: ct.author3 ?? "James Okoro",
      role: ct.role3 ?? "CTO, Launchpad",
      quote: ct.quote3 ?? "Saved our team weeks of development time. Absolutely worth it.",
    },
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
          {testimonials.map((t) => (
            <div
              key={t.name}
              className={styles.card}
              data-slot="card"
              style={{
                background: themeCardBg(theme),
                borderRadius: RADIUS_CARD[borderRadius],
                border: `1px solid ${themeBorder(theme)}`,
              }}
            >
              <p
                className={styles.quote}
                data-slot="quote"
                style={{ color: colors.paragraph, fontFamily: fonts.body }}
              >
                &ldquo;{t.quote}&rdquo;
              </p>
              <div>
                <div
                  className={styles.authorName}
                  data-slot="name"
                  style={{ color: colors.primary, fontFamily: fonts.heading }}
                >
                  {t.name}
                </div>
                <div
                  className={styles.authorRole}
                  data-slot="role"
                  style={{ color: colors.secondary, fontFamily: fonts.body }}
                >
                  {t.role}
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default TestimonialsA;
