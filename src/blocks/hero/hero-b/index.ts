import { defineBlock, field } from "@/core/blocks";
import HeroB from "./HeroB";

export default defineBlock({
  type: "hero",
  variant: "hero-b",
  version: 1,
  label: "Split Layout",
  category: "Hero",
  status: "legacy",
  fields: {
    label: field.text("Label", "Welcome"),
    heading: field.textarea("Heading", "We craft digital\nexperiences that matter"),
    subheading: field.textarea(
      "Subheading",
      "Strategy, design and technology — fused into seamless products people love to use.",
    ),
    primaryBtn: field.text("Button Text", "View Our Work"),
  },
  component: HeroB,
  design: {
    slots: {
      eyebrow: { label: "Label", role: "pill" },
      heading: { label: "Heading", role: "heading" },
      body: { label: "Body text", role: "body" },
      primary: { label: "Button", role: "button", variant: "filled" },
      media: { label: "Image placeholder", role: "image" },
    },
  },
});
