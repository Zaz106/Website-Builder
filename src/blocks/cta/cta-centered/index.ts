import { defineBlock, field } from "@/core/blocks";
import CenteredCTA from "./CenteredCTA";

export default defineBlock({
  type: "cta",
  variant: "cta-centered",
  version: 1,
  label: "Centered Card",
  category: "Call to action",
  status: "legacy",
  fields: {
    eyebrow: field.text("Eyebrow Label", "Get Started"),
    heading: field.text("Heading", "Start building something great today"),
    description: field.textarea(
      "Description",
      "Lorem ipsum dolor sit amet, consectetur adipiscing elit. Sed do eiusmod tempor incididunt ut labore.",
    ),
    primaryBtn: field.text("Primary Button", "Get Started"),
    secondaryBtn: field.text("Secondary Button", "Learn More"),
  },
  component: CenteredCTA,
  design: {
    slots: {
      card: { label: "Card", role: "card" },
      eyebrow: { label: "Eyebrow", role: "pill" },
      heading: { label: "Heading", role: "heading" },
      body: { label: "Description", role: "body" },
      primary: { label: "Primary button", role: "button", variant: "filled" },
      secondary: { label: "Secondary button", role: "button", variant: "ghost" },
    },
  },
});
