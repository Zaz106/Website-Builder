import { defineBlock, field } from "@/core/blocks";
import SpinnyFooter from "./SpinnyFooter";

export default defineBlock({
  type: "footer",
  variant: "footer-spinny",
  version: 1,
  label: "Scrolling Banner",
  category: "Footer",
  status: "legacy",
  placement: "end",
  maxPerPage: 1,
  fields: {
    navItems: field.commaList("Nav Items", "HOME, ABOUT, SERVICES, WORK, BLOG, FAQ, CONTACT"),
    copyright: field.text("Copyright", "© 2025. All Rights Reserved."),
    legalText: field.text("Legal Link Text", "LEGAL"),
  },
  component: SpinnyFooter,
  design: {
    root: { background: false, spacing: false },
    slots: {
      link: {
        label: "Scrolling links",
        role: "link",
        repeats: true,
        controls: ["color", "font", "weight", "tracking", "case", "underline"],
        siteProps: ["font", "weight", "tracking", "case", "underline"],
      },
      copyright: {
        label: "Copyright",
        role: "body",
        siteProps: ["font", "size", "weight", "lineHeight", "tracking", "case", "align"],
      },
      legalLink: {
        label: "Legal link",
        role: "link",
        controls: ["color", "font", "weight", "tracking", "case", "underline"],
        siteProps: ["font", "weight", "tracking", "case", "underline"],
      },
    },
  },
});
