import { defineBlock, field } from "@/core/blocks";
import NavB from "./NavB";

export default defineBlock({
  type: "nav",
  variant: "nav-b",
  version: 1,
  label: "Centered Stack",
  category: "Navigation",
  status: "legacy",
  placement: "start",
  maxPerPage: 1,
  fields: {
    logo: field.text("Logo Text", "LOGO"),
    links: field.commaList("Nav Links", "Home, About, Services, Work, Contact"),
  },
  component: NavB,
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
    },
  },
});
