import { defineBlock, field } from "@/core/blocks";
import FeatureE from "./FeatureE";

export default defineBlock({
  type: "features",
  variant: "features-e",
  version: 1,
  label: "Split Image",
  category: "Features",
  status: "legacy",
  fields: {
    badge: field.text("Badge Text", "Our Approach"),
    heading: field.textarea("Heading", "We Blend Beauty\nAnd Functionality\nSeamlessly"),
    subtitle: field.textarea(
      "Subtitle",
      "Our user-friendly designs make navigating a breeze, ensuring visitors enjoy both seamless experiences and make.",
    ),
    ctaText: field.text("CTA Text", "Get In Touch Now"),
  },
  component: FeatureE,
  design: {
    slots: {
      badge: { label: "Badge", role: "pill" },
      heading: { label: "Heading", role: "heading" },
      intro: { label: "Intro", role: "body" },
      cta: { label: "Button", role: "button", variant: "filled" },
      media: { label: "Image", role: "image" },
    },
  },
});
