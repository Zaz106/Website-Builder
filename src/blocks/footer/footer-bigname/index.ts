import { defineBlock, field } from "@/core/blocks";
import BigNameFooter from "./BigNameFooter";

export default defineBlock({
  type: "footer",
  variant: "footer-bigname",
  version: 1,
  label: "Fading Brand",
  category: "Footer",
  status: "legacy",
  placement: "end",
  maxPerPage: 1,
  fields: {
    logo: field.text("Brand Name", "Brand"),
    logoImage: field.image("Logo image (optional)", { src: "", alt: "" }),
    tagline: field.text("Tagline", "Lorem ipsum dolor sit amet, consectetur adipiscing elit."),
    col1Title: field.text("Column 1 Title", "Pages"),
    col1Links: field.commaList("Column 1 Links", "Home, About, Services, Pricing, Contact"),
    col2Title: field.text("Column 2 Title", "Company"),
    col2Links: field.commaList("Column 2 Links", "Blog, Careers, Press, Contact"),
    socialLinks: field.commaList("Social Links", "Instagram, X, Facebook, LinkedIn, TikTok"),
    copyright: field.text("Copyright", "© 2025 Brand. All rights reserved."),
  },
  component: BigNameFooter,
  design: {
    root: { spacing: false },
    slots: {
      logo: {
        label: "Logo",
        role: "heading",
        fields: ["logo", "logoImage"],
        controls: ["color", "font", "size", "weight", "tracking", "case"],
        siteProps: ["color", "font", "weight", "tracking", "case"],
      },
      tagline: { label: "Tagline", role: "body" },
      social: {
        label: "Social icons",
        role: "link",
        repeats: true,
        controls: ["color"],
        siteProps: ["color"],
      },
      columnTitle: { label: "Column titles", role: "subheading", repeats: true },
      link: { label: "Links", role: "link", repeats: true },
      bigName: {
        label: "Big brand name",
        role: "heading",
        controls: ["color", "font", "weight", "tracking", "case"],
        siteProps: ["font", "weight", "tracking", "case"],
      },
      copyright: { label: "Copyright", role: "body" },
    },
  },
});
