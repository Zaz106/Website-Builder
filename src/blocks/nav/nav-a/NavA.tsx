import React from "react";
import type { BlockComponentProps, ImageValue } from "@/core/blocks";
import { RADIUS, themeBg, themeMutedText, contrastText } from "@/blocks/_shared/styles";
import layout from "@/blocks/_shared/layout.module.css";
import { BrandLogo } from "@/blocks/_shared/BrandLogo";
import styles from "./NavA.module.css";

type Content = { logo: string; logoImage: ImageValue; links: string; ctaText: string };

const NavA = ({ content: ct, theme: globalStyles }: BlockComponentProps<Content>) => {
  const { colors, borderRadius, mode: theme, fonts } = globalStyles;

  const logo = ct.logo ?? "Logo";
  const links = (ct.links ?? "Home, About, Work, Contact").split(", ").filter(Boolean);
  const ctaText = ct.ctaText ?? "Get Started";

  return (
    <nav className={styles.nav} style={{ background: themeBg(theme) }}>
      <div className={`${layout.inner} ${styles.inner}`}>
        <div
          className={styles.logo}
          data-slot="logo"
          style={{ color: colors.primary, fontFamily: fonts.heading }}
        >
          <BrandLogo image={ct.logoImage} text={logo} />
        </div>
        <div className={styles.links}>
          {links.map((item) => (
            <span
              key={item}
              className={styles.link}
              data-slot="link"
              style={{ color: themeMutedText(theme), fontFamily: fonts.body }}
            >
              {item}
            </span>
          ))}
        </div>
        <div
          className={styles.cta}
          data-slot="cta"
          style={{
            borderRadius: RADIUS[borderRadius],
            background: colors.accent,
            color: contrastText(colors.accent),
            fontFamily: fonts.body,
          }}
        >
          {ctaText}
        </div>
      </div>
    </nav>
  );
};

export default NavA;
