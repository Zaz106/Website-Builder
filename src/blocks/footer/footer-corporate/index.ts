import { defineBlock, field } from "@/core/blocks";
import CorporateFooter from "./CorporateFooter";

export default defineBlock({
  type: "footer",
  variant: "footer-corporate",
  version: 1,
  label: "Corporate",
  category: "Footer",
  status: "legacy",
  placement: "end",
  maxPerPage: 1,
  fields: {
    logo: field.text("Logo / Brand Name", "Brand"),
    logoImage: field.image("Logo image (optional)", { src: "", alt: "" }),
    tagline: field.textarea(
      "Tagline",
      "Lorem ipsum dolor sit amet, consectetur adipiscing elit. Sed do eiusmod tempor incididunt.",
    ),
    col1Title: field.text("Column 1 Title", "Pages"),
    col1Links: field.commaList("Column 1 Links", "Home, About, Services, Pricing, Contact"),
    col2Title: field.text("Column 2 Title", "Resources"),
    col2Links: field.commaList("Column 2 Links", "Blog, Docs, Newsletter, Guides"),
    col3Title: field.text("Column 3 Title", "Company"),
    col3Links: field.commaList("Column 3 Links", "About, Careers, Press, Partners"),
    copyright: field.text("Copyright", "© 2025 Brand. All rights reserved."),
    legal1: field.text("Legal Link 1", "Terms of Service"),
    legal2: field.text("Legal Link 2", "Privacy Policy"),
  },
  component: CorporateFooter,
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
      columnTitle: { label: "Column titles", role: "subheading", repeats: true },
      link: { label: "Links", role: "link", repeats: true },
      copyright: { label: "Copyright", role: "body" },
      legalLink: { label: "Legal links", role: "link", repeats: true },
      bigName: {
        label: "Big brand name",
        role: "heading",
        controls: ["color", "font", "weight", "tracking", "case"],
        siteProps: ["font", "weight", "tracking", "case"],
      },
    },
  },
});
