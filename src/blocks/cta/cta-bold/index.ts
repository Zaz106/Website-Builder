import { defineBlock, field } from "@/core/blocks";
import BoldCTA from "./BoldCTA";

export default defineBlock({
  type: "cta",
  variant: "cta-bold",
  version: 1,
  label: "Bold Email",
  category: "Call to action",
  status: "legacy",
  fields: {
    heading: field.text("Heading", "STAY IN\nTHE LOOP"),
    placeholder: field.text("Input Placeholder", "Enter your email"),
    btnText: field.text("Button Text", "Subscribe"),
    subtext: field.text("Subtext", "No spam. Unsubscribe anytime."),
  },
  component: BoldCTA,
  runtime: "interactive",
  design: {
    slots: {
      heading: { label: "Heading", role: "heading" },
      primary: { label: "Button", role: "button", variant: "filled" },
      subtext: { label: "Small print", role: "body" },
    },
  },
});
