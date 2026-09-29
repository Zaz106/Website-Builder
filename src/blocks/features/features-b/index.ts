import { defineBlock, field } from "@/core/blocks";
import FeatureB from "./FeatureB";

export default defineBlock({
  type: "features",
  variant: "features-b",
  version: 1,
  label: "Numbered List",
  category: "Features",
  status: "legacy",
  fields: {
    title: field.text("Section Title", "How we work"),
    item1Title: field.text("Step 1 Title", "Strategy"),
    item1Desc: field.textarea(
      "Step 1 Description",
      "We start with deep research to understand your goals and audience.",
    ),
    item2Title: field.text("Step 2 Title", "Design"),
    item2Desc: field.textarea(
      "Step 2 Description",
      "Pixel-perfect interfaces built with your brand identity in mind.",
    ),
    item3Title: field.text("Step 3 Title", "Development"),
    item3Desc: field.textarea(
      "Step 3 Description",
      "Clean, performant code that scales with your business.",
    ),
    item4Title: field.text("Step 4 Title", "Launch"),
    item4Desc: field.textarea(
      "Step 4 Description",
      "We handle deployment, testing and post-launch support.",
    ),
  },
  component: FeatureB,
  design: {
    slots: {
      heading: { label: "Heading", role: "heading" },
      number: { label: "Step number", role: "pill", repeats: true },
      itemTitle: { label: "Step title", role: "subheading", repeats: true },
      itemText: { label: "Step text", role: "body", repeats: true },
    },
  },
});
