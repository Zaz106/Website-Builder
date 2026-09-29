import { defineBlock, field } from "@/core/blocks";
import ImmersiveCTA from "./ImmersiveCTA";

export default defineBlock({
  type: "cta",
  variant: "cta-immersive",
  version: 1,
  label: "Immersive",
  category: "Call to action",
  status: "legacy",
  fields: {
    heading: field.text("Heading", "Let's build something great together"),
    description: field.textarea(
      "Description",
      "Lorem ipsum dolor sit amet, consectetur adipiscing elit. Get in touch to start your next project.",
    ),
    primaryBtn: field.text("Primary Button", "Get Started"),
    secondaryBtn: field.text("Secondary Button", "Learn More"),
  },
  component: ImmersiveCTA,
  design: {
    root: { background: false },
    slots: {
      heading: { label: "Heading", role: "heading" },
      body: { label: "Description", role: "body" },
      primary: { label: "Primary button", role: "button", variant: "filled" },
      secondary: { label: "Secondary button", role: "button", variant: "ghost" },
    },
  },
});
