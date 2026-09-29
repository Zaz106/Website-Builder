import { migrateImageUrl } from "@/blocks/_shared/media";
import { defineBlock, field } from "@/core/blocks";
import SplitCTAFlipped from "./SplitCTAFlipped";

export default defineBlock({
  type: "cta",
  variant: "cta-split-flipped",
  version: 2,
  migrate: (props, from) => (from < 2 ? migrateImageUrl(props) : props),
  label: "Split Right",
  category: "Call to action",
  status: "legacy",
  fields: {
    eyebrow: field.text("Eyebrow Label", "Our Offer"),
    heading: field.text("Heading", "Built for Scale, Designed for You"),
    feature1Title: field.text("Feature 1 Title", "Performance"),
    feature1Desc: field.textarea(
      "Feature 1 Description",
      "Lorem ipsum dolor sit amet, consectetur adipiscing elit.",
    ),
    feature2Title: field.text("Feature 2 Title", "Reliability"),
    feature2Desc: field.textarea(
      "Feature 2 Description",
      "Duis aute irure dolor in reprehenderit in voluptate velit.",
    ),
    primaryBtn: field.text("Primary Button", "Get Started"),
    secondaryBtn: field.text("Secondary Button", "Learn More"),
    image: field.image("Image (optional)", { src: "", alt: "" }),
  },
  component: SplitCTAFlipped,
  design: {
    slots: {
      eyebrow: { label: "Eyebrow", role: "pill" },
      heading: { label: "Heading", role: "heading" },
      featureTitle: { label: "Feature title", role: "subheading", repeats: true },
      featureText: { label: "Feature text", role: "body", repeats: true },
      primary: { label: "Primary button", role: "button", variant: "filled" },
      secondary: { label: "Secondary button", role: "button", variant: "ghost" },
      media: { label: "Image", role: "image" },
    },
  },
});
