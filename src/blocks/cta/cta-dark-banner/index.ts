import { defineBlock, field } from "@/core/blocks";
import DarkBannerCTA from "./DarkBannerCTA";

export default defineBlock({
  type: "cta",
  variant: "cta-dark-banner",
  version: 1,
  label: "Dark Banner",
  category: "Call to action",
  status: "legacy",
  fields: {
    heading: field.textarea("Heading", "Take the next step toward a better experience"),
    subheading: field.textarea(
      "Subheading",
      "Lorem ipsum dolor sit amet, consectetur adipiscing elit sed do eiusmod.",
    ),
    primaryBtn: field.text("Primary Button", "Get Started"),
    secondaryBtn: field.text("Secondary Button", "Learn More"),
  },
  component: DarkBannerCTA,
  design: {
    root: { background: false },
    slots: {
      heading: { label: "Heading", role: "heading" },
      body: { label: "Body text", role: "body" },
      primary: { label: "Primary button", role: "button", variant: "filled" },
      secondary: { label: "Secondary button", role: "button", variant: "link" },
    },
  },
});
