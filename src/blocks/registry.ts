import navLmsc from "./nav/nav-lmsc";
import navLuxe from "./nav/nav-luxe";
import port0 from "./hero/hero-lmsc";
import port1 from "./hero/hero-luxe";
import port2 from "./stats/stats-lmsc";
import port3 from "./features/features-lmsc-about";
import port4 from "./features/features-lmsc-services";
import port5 from "./gallery/gallery-lmsc-projects";
import port6 from "./testimonials/testimonials-lmsc";
import port7 from "./cta/cta-lmsc";
import port8 from "./features/features-luxe-intro";
import port9 from "./features/features-luxe-split";
import port10 from "./features/features-luxe-services";
import port11 from "./gallery/gallery-luxe-work";
import port12 from "./testimonials/testimonials-luxe";
import port13 from "./logos/logos-luxe";
import port14 from "./pricing/pricing-luxe";
import port15 from "./footer/footer-lmsc";
import port16 from "./footer/footer-luxe";
import { createRegistry } from "@/core/blocks";

import heroMedia from "./hero/hero-media";
import featuresCards from "./features/features-cards";

// Legacy blocks carried over from the original builder. Replace them one by one (see docs/BLOCKS.md).
import navA from "./nav/nav-a";
import navB from "./nav/nav-b";
import heroA from "./hero/hero-a";
import heroB from "./hero/hero-b";
import heroC from "./hero/hero-c";
import featuresA from "./features/features-a";
import featuresB from "./features/features-b";
import featuresC from "./features/features-c";
import featuresD from "./features/features-d";
import featuresE from "./features/features-e";
import testimonialsA from "./testimonials/testimonials-a";
import testimonialsB from "./testimonials/testimonials-b";
import testimonialsC from "./testimonials/testimonials-c";
import galleryA from "./gallery/gallery-a";
import galleryB from "./gallery/gallery-b";
import pricingA from "./pricing/pricing-a";
import pricingB from "./pricing/pricing-b";
import pricingC from "./pricing/pricing-c";
import faqA from "./faq/faq-a";
import faqB from "./faq/faq-b";
import faqC from "./faq/faq-c";
import ctaBold from "./cta/cta-bold";
import ctaCentered from "./cta/cta-centered";
import ctaFlat from "./cta/cta-flat";
import ctaSplit from "./cta/cta-split";
import ctaSplitFlipped from "./cta/cta-split-flipped";
import ctaGradient from "./cta/cta-gradient";
import ctaDarkBanner from "./cta/cta-dark-banner";
import ctaImmersive from "./cta/cta-immersive";
import footerClassic from "./footer/footer-classic";
import footerSpinny from "./footer/footer-spinny";
import footerBigname from "./footer/footer-bigname";
import footerImmersive from "./footer/footer-immersive";
import footerMinimal from "./footer/footer-minimal";
import footerCorporate from "./footer/footer-corporate";
import statsA from "./stats/stats-a";
import logobannerA from "./logobanner/logobanner-a";

export const registry = createRegistry([
 navLmsc, navLuxe,
  port0,
  port1,
  port2,
  port3,
  port4,
  port5,
  port6,
  port7,
  port8,
  port9,
  port10,
  port11,
  port12,
  port13,
  port14,
  port15,
  port16,
  heroMedia,
  featuresCards,
  navA,
  navB,
  heroA,
  heroB,
  heroC,
  featuresA,
  featuresB,
  featuresC,
  featuresD,
  featuresE,
  testimonialsA,
  testimonialsB,
  testimonialsC,
  galleryA,
  galleryB,
  pricingA,
  pricingB,
  pricingC,
  faqA,
  faqB,
  faqC,
  ctaBold,
  ctaCentered,
  ctaFlat,
  ctaSplit,
  ctaSplitFlipped,
  ctaGradient,
  ctaDarkBanner,
  ctaImmersive,
  footerClassic,
  footerSpinny,
  footerBigname,
  footerImmersive,
  footerMinimal,
  footerCorporate,
  statsA,
  logobannerA,
]);
