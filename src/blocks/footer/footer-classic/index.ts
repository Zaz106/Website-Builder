import { defineBlock, field } from "@/core/blocks";
import FooterClassic from "./FooterClassic";

export default defineBlock({
  type: "footer",
  variant: "footer-classic",
  version: 1,
  label: "Classic",
  category: "Footer",
  status: "legacy",
  placement: "end",
  maxPerPage: 1,
  fields: {
    logo: field.text("Logo Text", "Brand"),
    logoImage: field.image("Logo image (optional)", { src: "", alt: "" }),
    tagline: field.textarea(
      "Tagline",
      "Lorem ipsum dolor sit amet, consectetur adipiscing elit sed do eiusmod.",
    ),
    col1Title: field.text("Column 1 Title", "Pages"),
    col1Links: field.commaList("Column 1 Links", "Home, About, Services, Pricing, Contact"),
    col2Title: field.text("Column 2 Title", "Company"),
    col2Links: field.commaList("Column 2 Links", "About, Team, Careers, Blog"),
    col3Title: field.text("Column 3 Title", "Support"),
    col3Links: field.commaList("Column 3 Links", "Help, Contact, FAQ"),
    copyright: field.text("Copyright", "© 2025 Brand. All rights reserved."),
  },
  component: FooterClassic,
  design: {
    root: { spacing: false },
    slots: {
      panel: { label: "Panel", role: "card" },
      logo: {
        label: "Logo",
        role: "heading",
        fields: ["logo", "logoImage"],
        controls: ["color", "font", "size", "weight", "tracking", "case"],
        siteProps: ["color", "font", "weight", "tracking", "case"],
      },
      tagline: { label: "Tagline", role: "body" },
      columnTitle: { label: "Column titles", role: "subheading", repeats: true },
      link: { label: "Links", role: "link", repeats: true },
      copyright: { label: "Copyright", role: "body" },
      socialLabel: { label: "Social label", role: "body" },
      social: {
        label: "Social icons",
        role: "link",
        repeats: true,
        controls: ["color"],
        siteProps: ["color"],
      },
    },
  },
});
