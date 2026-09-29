import { defineBlock, field } from "@/core/blocks";
import MinimalFooter from "./MinimalFooter";

export default defineBlock({
  type: "footer",
  variant: "footer-minimal",
  version: 1,
  label: "Minimalist Grid",
  category: "Footer",
  status: "legacy",
  placement: "end",
  maxPerPage: 1,
  fields: {
    logoText: field.text("Logo Text", "Brand"),
    logoImage: field.image("Logo image (optional)", { src: "", alt: "" }),
    tagline: field.text("Tagline", "Questions or feedback? Get in touch."),
    email: field.text("Email", "hello@example.com"),
    phone: field.text("Phone", "+1 234 567 890"),
    navLinks: field.commaList("Nav Links", "Home, About, Services, Pricing, Contact"),
    resourceLinks: field.commaList("Resource Links", "Blog, Guides, Docs, Support"),
    supportLinks: field.commaList("Support Links", "FAQ, Contact, Terms, Privacy"),
    copyright: field.text("Copyright", "© 2025 Brand. All rights reserved."),
  },
  component: MinimalFooter,
  design: {
    root: { spacing: false },
    slots: {
      logo: {
        label: "Logo",
        role: "heading",
        fields: ["logoText", "logoImage"],
        controls: ["color", "font", "size", "weight", "tracking", "case"],
        siteProps: ["color", "font", "weight", "tracking", "case"],
      },
      link: { label: "Links", role: "link", repeats: true },
      contactLabel: { label: "Contact labels", role: "body", repeats: true },
      contact: {
        label: "Email and phone",
        role: "link",
        repeats: true,
        siteProps: ["color", "font", "weight", "tracking", "case", "underline"],
      },
      columnTitle: { label: "Column titles", role: "subheading", repeats: true },
      copyright: { label: "Copyright", role: "body" },
      legalLink: { label: "Legal links", role: "link", repeats: true },
    },
  },
});
