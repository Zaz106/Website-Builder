import { defineBlock, field } from "@/core/blocks";
import HeroC from "./HeroC";

export default defineBlock({
  type: "hero",
  variant: "hero-c",
  version: 1,
  label: "Statement",
  category: "Hero",
  status: "legacy",
  fields: {
    word1: field.text("Word 1", "SOFTWARE"),
    word2: field.text("Word 2", "SOLUTIONS"),
    description: field.textarea(
      "Description",
      "We design, develop, and deploy scalable digital products that help companies grow faster and operate smarter.",
    ),
    ctaText: field.text("CTA Text", "Explore More"),
  },
  component: HeroC,
  design: {
    root: { background: false },
    slots: {
      heading: { label: "Heading", role: "heading" },
      body: { label: "Description", role: "body" },
      primary: { label: "Button", role: "button", variant: "link" },
    },
  },
});
