import { defineBlock, field } from "@/core/blocks";
import FeatureC from "./FeatureC";

export default defineBlock({
  type: "features",
  variant: "features-c",
  version: 1,
  label: "Values Grid",
  category: "Features",
  status: "legacy",
  fields: {
    badge: field.text("Badge Text", "Who We Are"),
    heading: field.textarea("Heading", "Passionate Creators,\nInnovators, And Visionaries"),
    subtitle: field.textarea(
      "Subtitle",
      "We are a team of visionary creators, strategists, and technologists. With a deep passion for design and a commitment to excellence.",
    ),
    card1Title: field.text("Card 1 Title", "Client-Centric Approach"),
    card1Desc: field.textarea(
      "Card 1 Description",
      "We listen closely and craft every pixel with your goals in mind, ensuring a tailored and purposeful design.",
    ),
    card2Title: field.text("Card 2 Title", "Strategic Thinking"),
    card2Desc: field.textarea(
      "Card 2 Description",
      "Every decision is backed by strategy. We ensure Honesta's vision aligns with real business outcomes.",
    ),
    card3Title: field.text("Card 3 Title", "Creative Excellence"),
    card3Desc: field.textarea(
      "Card 3 Description",
      "From bold visuals to micro-interactions, we pursue creativity that resonates and elevates every touchpoint.",
    ),
    card4Title: field.text("Card 4 Title", "Timely Delivery"),
    card4Desc: field.textarea(
      "Card 4 Description",
      "We respect your time. Projects are scoped, planned and delivered on schedule without compromising quality.",
    ),
  },
  component: FeatureC,
  design: {
    slots: {
      badge: { label: "Badge", role: "pill" },
      heading: { label: "Heading", role: "heading" },
      intro: { label: "Intro", role: "body" },
      card: { label: "Card", role: "card", repeats: true },
      cardTitle: { label: "Card title", role: "subheading", repeats: true },
      cardText: { label: "Card text", role: "body", repeats: true },
    },
  },
});
