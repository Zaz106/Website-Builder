import { migrateImageUrl } from "@/blocks/_shared/media";
import { defineBlock, field } from "@/core/blocks";
import SplitCTA from "./SplitCTA";

export default defineBlock({
  type: "cta",
  variant: "cta-split",
  version: 2,
  migrate: (props, from) => (from < 2 ? migrateImageUrl(props) : props),
  label: "Split Left",
  category: "Call to action",
  status: "legacy",
  fields: {
    eyebrow: field.text("Eyebrow Label", "Why Us"),
    heading: field.text("Heading", "Solutions for Every Need"),
    feature1Title: field.text("Feature 1 Title", "Fast Setup"),
    feature1Desc: field.textarea(
      "Feature 1 Description",
      "Lorem ipsum dolor sit amet, consectetur adipiscing elit.",
    ),
    feature2Title: field.text("Feature 2 Title", "Reliable"),
    feature2Desc: field.textarea(
      "Feature 2 Description",
      "Ut enim ad minim veniam, quis nostrud exercitation ullamco.",
    ),
    primaryBtn: field.text("Primary Button", "Get Started"),
    secondaryBtn: field.text("Secondary Button", "Learn More"),
    image: field.image("Image (optional)", { src: "", alt: "" }),
  },
  component: SplitCTA,
  design: {
    slots: {
      media: { label: "Image", role: "image" },
      eyebrow: { label: "Eyebrow", role: "pill" },
      heading: { label: "Heading", role: "heading" },
      featureTitle: { label: "Feature title", role: "subheading", repeats: true },
      featureText: { label: "Feature text", role: "body", repeats: true },
      primary: { label: "Primary button", role: "button", variant: "filled" },
      secondary: { label: "Secondary button", role: "button", variant: "ghost" },
    },
  },
});
