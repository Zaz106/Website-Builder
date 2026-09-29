import { defineBlock, field } from "@/core/blocks";
import HeroA from "./HeroA";

export default defineBlock({
  type: "hero",
  variant: "hero-a",
  version: 1,
  label: "Centered Fullwidth",
  category: "Hero",
  status: "legacy",
  fields: {
    heading: field.textarea("Heading", "Build beautiful websites\nwithout the complexity"),
    subheading: field.textarea(
      "Subheading",
      "A modern, intuitive web builder that lets you bring your vision to life with zero friction.",
    ),
    primaryBtn: field.text("Primary Button", "Start Building"),
    secondaryBtn: field.text("Secondary Button", "Learn More"),
  },
  component: HeroA,
  design: {
    slots: {
      heading: { label: "Heading", role: "heading" },
      body: { label: "Body text", role: "body" },
      primary: { label: "Primary button", role: "button", variant: "filled" },
      secondary: { label: "Secondary button", role: "button", variant: "ghost" },
    },
  },
});
