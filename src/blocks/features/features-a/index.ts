import { defineBlock, field } from "@/core/blocks";
import FeatureA from "./FeatureA";

export default defineBlock({
  type: "features",
  variant: "features-a",
  version: 1,
  label: "Card Grid",
  category: "Features",
  status: "legacy",
  fields: {
    title: field.text("Section Title", "Features"),
    subtitle: field.text("Subtitle", "Everything you need to build a standout website."),
    card1Title: field.text("Card 1 Title", "Lightning Fast"),
    card1Desc: field.textarea(
      "Card 1 Description",
      "Optimised performance out of the box with near-instant load times.",
    ),
    card2Title: field.text("Card 2 Title", "Pixel Perfect"),
    card2Desc: field.textarea(
      "Card 2 Description",
      "Every element is crafted to be crisp and precise on any screen size.",
    ),
    card3Title: field.text("Card 3 Title", "Fully Responsive"),
    card3Desc: field.textarea(
      "Card 3 Description",
      "Layouts that automatically adapt to any device or viewport.",
    ),
  },
  component: FeatureA,
  design: {
    slots: {
      heading: { label: "Heading", role: "heading" },
      intro: { label: "Intro", role: "body" },
      card: { label: "Card", role: "card", repeats: true },
      cardTitle: { label: "Card title", role: "subheading", repeats: true },
      cardText: { label: "Card text", role: "body", repeats: true },
    },
  },
});
