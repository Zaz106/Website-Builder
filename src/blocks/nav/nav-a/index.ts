import { defineBlock, field } from "@/core/blocks";
import NavA from "./NavA";

export default defineBlock({
  type: "nav",
  variant: "nav-a",
  version: 1,
  label: "Horizontal Bar",
  category: "Navigation",
  status: "legacy",
  placement: "start",
  maxPerPage: 1,
  fields: {
    logo: field.text("Logo Text", "Logo"),
    links: field.commaList("Nav Links", "Home, About, Work, Contact"),
    ctaText: field.text("Button Text", "Get Started"),
  },
  component: NavA,
  design: {
    root: { spacing: false },
    slots: {
      logo: {
        label: "Logo",
        role: "heading",
        controls: ["color", "font", "size", "weight", "tracking", "case"],
        siteProps: ["color", "font", "weight", "tracking", "case"],
      },
      link: { label: "Links", role: "link", repeats: true },
      cta: { label: "Button", role: "button", variant: "filled" },
    },
  },
});
