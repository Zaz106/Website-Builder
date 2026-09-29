import React from "react";
import type { BlockComponentProps } from "@/core/blocks";
import { contrastText } from "@/blocks/_shared/styles";
import layout from "@/blocks/_shared/layout.module.css";
import styles from "./SpinnyFooter.module.css";

const SpinnyFooter = ({ content, theme: globalStyles }: BlockComponentProps) => {
  const { colors, fonts } = globalStyles;

  const navItems = (
    content.navItems ?? "HOME, ABOUT US, PROJECTS, NEWS/BLOG, SHOP, FAQ, CONTACT US"
  )
    .split(/\s*,\s*/)
    .filter(Boolean)
    .map((name) => ({ name, href: "#" }));

  const copyright =
    content.copyright ?? "Copyright \u00a9 2026 Business Name. All rights reserved.";
  const legalText = content.legalText ?? "THE LEGAL STUFF";
  const textColor = contrastText(colors.accent);

  return (
    <footer className={styles.footer} style={{ backgroundColor: colors.accent, color: textColor }}>
      <div className={styles.carouselContainer}>
        <nav className={styles.nav}>
          <div className={styles.navTrack}>
            {/* First set */}
            {navItems.map((item, index) => (
              <a
                key={`set1-${index}`}
                href={item.href}
                data-slot="link"
                style={{ fontFamily: fonts.heading, color: textColor }}
              >
                {item.name}
              </a>
            ))}
            {/* Duplicate set for seamless loop */}
            {navItems.map((item, index) => (
              <a
                key={`set2-${index}`}
                href={item.href}
                data-slot="link"
                style={{ fontFamily: fonts.heading, color: textColor }}
              >
                {item.name}
              </a>
            ))}
          </div>
        </nav>
      </div>
      <div className={layout.inner}>
        <div className={styles.copy} data-slot="copyright" style={{ fontFamily: fonts.body }}>
          {copyright}
        </div>
        <a
          href="#"
          className={styles.legal}
          data-slot="legalLink"
          style={{ fontFamily: fonts.heading, color: textColor }}
        >
          {legalText}
        </a>
      </div>
    </footer>
  );
};

export default SpinnyFooter;
