import { defineBlock, field } from "@/core/blocks";
import FlatCTA from "./FlatCTA";

export default defineBlock({
  type: "cta",
  variant: "cta-flat",
  version: 1,
  label: "Flat Centered",
  category: "Call to action",
  status: "legacy",
  fields: {
    eyebrow: field.text("Eyebrow Label", "Get Started"),
    heading: field.text("Heading", "Ready to bring your vision to life?"),
    description: field.textarea(
      "Description",
      "Lorem ipsum dolor sit amet, consectetur adipiscing elit. Sed do eiusmod tempor incididunt ut labore.",
    ),
    primaryBtn: field.text("Primary Button", "Get Started"),
    secondaryBtn: field.text("Secondary Button", "Learn More"),
  },
  component: FlatCTA,
  design: {
    slots: {
      eyebrow: { label: "Eyebrow", role: "pill" },
      heading: { label: "Heading", role: "heading" },
      body: { label: "Description", role: "body" },
      primary: { label: "Primary button", role: "button", variant: "filled" },
      secondary: { label: "Secondary button", role: "button", variant: "ghost" },
    },
  },
});
