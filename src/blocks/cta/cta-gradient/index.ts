import { defineBlock, field } from "@/core/blocks";
import GradientCTA from "./GradientCTA";

export default defineBlock({
  type: "cta",
  variant: "cta-gradient",
  version: 1,
  label: "Scenic",
  category: "Call to action",
  status: "legacy",
  fields: {
    heading: field.textarea("Heading", "Clarity, structure, and speed for your workflow"),
    btnText: field.text("Button Text", "Get Started"),
  },
  component: GradientCTA,
  design: {
    root: { background: false },
    slots: {
      heading: { label: "Heading", role: "heading" },
      primary: { label: "Button", role: "button", variant: "filled" },
    },
  },
});
