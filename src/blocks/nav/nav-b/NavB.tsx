import React from "react";
import type { BlockComponentProps } from "@/core/blocks";
import { themeBg } from "@/blocks/_shared/styles";
import layout from "@/blocks/_shared/layout.module.css";
import styles from "./NavB.module.css";

const NavB = ({ content: ct, theme: globalStyles }: BlockComponentProps) => {
  const { colors, mode: theme, fonts } = globalStyles;

  const logo = ct.logo ?? "LOGO";
  const links = (ct.links ?? "Home, About, Services, Work, Contact").split(", ").filter(Boolean);

  return (
    <nav className={styles.nav} style={{ background: themeBg(theme) }}>
      <div className={`${layout.inner} ${styles.inner}`}>
        <div
          className={styles.logo}
          data-slot="logo"
          style={{ color: colors.primary, fontFamily: fonts.heading }}
        >
          {logo}
        </div>
        <div className={styles.links}>
          {links.map((item) => (
            <span
              key={item}
              className={styles.link}
              data-slot="link"
              style={{ color: colors.paragraph, fontFamily: fonts.body }}
            >
              {item}
            </span>
          ))}
        </div>
      </div>
    </nav>
  );
};

export default NavB;
