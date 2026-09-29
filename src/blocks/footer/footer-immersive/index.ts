import { defineBlock, field } from "@/core/blocks";
import ImmersiveFooter from "./ImmersiveFooter";

export default defineBlock({
  type: "footer",
  variant: "footer-immersive",
  version: 1,
  label: "Immersive",
  category: "Footer",
  status: "legacy",
  placement: "end",
  maxPerPage: 1,
  fields: {
    logo: field.text("Logo Text", "Brand"),
    logoImage: field.image("Logo image (optional)", { src: "", alt: "" }),
    tagline: field.text("Top Tagline", "Build fast. Ship often."),
    brandName: field.text("Large Brand Name", "Brand"),
    col1Title: field.text("Column 1 Title", "Menu"),
    col1Links: field.commaList("Column 1 Links", "Home, About, Services, Pricing, Contact"),
    col2Title: field.text("Column 2 Title", "Socials"),
    col2Links: field.commaList("Column 2 Links", "Instagram, X, Facebook, LinkedIn, TikTok"),
    col3Title: field.text("Column 3 Title", "Resources"),
    col3Links: field.commaList("Column 3 Links", "Blog, Newsletter, Docs"),
  },
  component: ImmersiveFooter,
  design: {
    root: { background: false, spacing: false },
    slots: {
      logo: {
        label: "Logo",
        role: "heading",
        fields: ["logo", "logoImage"],
        controls: ["color", "font", "size", "weight", "tracking", "case"],
        siteProps: ["font", "weight", "tracking", "case"],
      },
      tagline: {
        label: "Tagline",
        role: "body",
        siteProps: ["font", "size", "weight", "lineHeight", "tracking", "case", "align"],
      },
      columnTitle: {
        label: "Column titles",
        role: "subheading",
        repeats: true,
        siteProps: ["font", "size", "weight", "lineHeight", "tracking", "case", "align"],
      },
      link: {
        label: "Links",
        role: "link",
        repeats: true,
        siteProps: ["font", "size", "weight", "tracking", "case", "underline"],
      },
      bigName: {
        label: "Big brand name",
        role: "heading",
        controls: ["color", "font", "weight", "tracking", "case"],
        siteProps: ["font", "weight", "tracking", "case"],
      },
    },
  },
});
