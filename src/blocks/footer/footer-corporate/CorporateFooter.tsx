import React from "react";
import type { BlockComponentProps, ImageValue } from "@/core/blocks";
import styles from "./CorporateFooter.module.css";
import layout from "@/blocks/_shared/layout.module.css";
import { BrandLogo } from "@/blocks/_shared/BrandLogo";

type Content = {
  logo: string;
  logoImage: ImageValue;
  tagline: string;
  col1Title: string;
  col1Links: string;
  col2Title: string;
  col2Links: string;
  col3Title: string;
  col3Links: string;
  copyright: string;
  legal1: string;
  legal2: string;
};

const CorporateFooter = ({ content: ct, theme: globalStyles }: BlockComponentProps<Content>) => {
  const { mode: theme, fonts } = globalStyles;

  const logo = ct.logo ?? "Brand";
  const tagline =
    ct.tagline ??
    "Building scalable digital experiences for modern businesses \u2014 designed with purpose, built with precision.";
  const copyright = ct.copyright ?? `\u00a9 ${new Date().getFullYear()} Brand. All rights reserved`;

  const col1Title = ct.col1Title ?? "Pages";
  const col1Links = (
    typeof ct.col1Links === "string"
      ? ct.col1Links
      : "Home, About Us, What We Do, Pricing, Contact Us"
  )
    .split(", ")
    .filter(Boolean);
  const col2Title = ct.col2Title ?? "Resources";
  const col2Links = (
    typeof ct.col2Links === "string"
      ? ct.col2Links
      : "Blog, Case Studies, Newsletter, Documentation"
  )
    .split(", ")
    .filter(Boolean);
  const col3Title = ct.col3Title ?? "Company";
  const col3Links = (
    typeof ct.col3Links === "string" ? ct.col3Links : "About Us, Careers, Press, Partners"
  )
    .split(", ")
    .filter(Boolean);

  const legal1 = ct.legal1 ?? "Terms of Service";
  const legal2 = ct.legal2 ?? "Privacy Policy";

  const isDark = theme === "dark";
  const bg = "var(--section-bg)";
  const textStrong = isDark ? "rgba(255,255,255,0.85)" : "rgba(0,0,0,0.85)";
  const textMuted = isDark ? "rgba(255,255,255,0.45)" : "rgba(0,0,0,0.45)";
  const textFaint = isDark ? "rgba(255,255,255,0.1)" : "rgba(0,0,0,0.1)";
  const border = "var(--color-border)";

  return (
    <footer className={styles.footer} style={{ backgroundColor: bg }}>
      <div className={layout.footerInner}>
        {/* Top section */}
        <div className={styles.top}>
          <div className={styles.brand}>
            <span
              className={styles.logoText}
              data-slot="logo"
              style={{ fontFamily: fonts.heading, color: textStrong }}
            >
              <BrandLogo image={ct.logoImage} text={logo} />
            </span>
            <p
              className={styles.tagline}
              data-slot="tagline"
              style={{ fontFamily: fonts.body, color: textMuted }}
            >
              {tagline}
            </p>
          </div>

          <div className={styles.navColumns}>
            {[
              { title: col1Title, links: col1Links },
              { title: col2Title, links: col2Links },
              { title: col3Title, links: col3Links },
            ].map((col) => (
              <div key={col.title} className={styles.navCol}>
                <p
                  className={styles.colTitle}
                  data-slot="columnTitle"
                  style={{ fontFamily: fonts.heading, color: textStrong }}
                >
                  {col.title}
                </p>
                {col.links.map((link) => (
                  <a
                    key={link}
                    href="#"
                    className={styles.navLink}
                    data-slot="link"
                    style={{ fontFamily: fonts.body, color: textMuted }}
                  >
                    {link}
                  </a>
                ))}
              </div>
            ))}
          </div>
        </div>

        {/* Bottom bar */}
        <div className={styles.bottomBar} style={{ borderTop: `1px solid ${border}` }}>
          <p
            className={styles.copyright}
            data-slot="copyright"
            style={{ fontFamily: fonts.body, color: textMuted }}
          >
            {copyright}
          </p>
          <div className={styles.legalLinks}>
            <a href="#" data-slot="legalLink" style={{ fontFamily: fonts.body, color: textMuted }}>
              {legal1}
            </a>
            <a href="#" data-slot="legalLink" style={{ fontFamily: fonts.body, color: textMuted }}>
              {legal2}
            </a>
          </div>
        </div>
      </div>
      {/* Giant faded brand name */}
      <div className={styles.bigNameWrap}>
        <span
          className={styles.bigName}
          data-slot="bigName"
          style={{ fontFamily: fonts.heading, color: textFaint }}
        >
          {logo}
        </span>
      </div>
    </footer>
  );
};

export default CorporateFooter;
