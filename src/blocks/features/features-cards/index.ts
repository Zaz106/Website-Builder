import { defineBlock, field, type InferContent } from "@/core/blocks";
import FeaturesCards from "./FeaturesCards";

const fields = {
  eyebrow: field.text("Eyebrow", "Why teams switch"),
  heading: field.textarea("Heading", "Everything you need,\nnothing you don't"),
  intro: field.textarea(
    "Intro",
    "Thoughtful defaults, fast pages and a workflow that stays out of your way.",
  ),
  columns: field.select(
    "Columns",
    "3",
    [
      { value: "2", label: "2" },
      { value: "3", label: "3" },
      { value: "4", label: "4" },
    ],
    { tab: "design" },
  ),
  items: field.repeater(
    "Cards",
    {
      title: field.text("Title", "Feature"),
      description: field.textarea("Description", "Describe the benefit in a sentence or two."),
    },
    [
      {
        title: "Fast by default",
        description: "Static pages, optimised fonts and zero layout shift.",
      },
      {
        title: "Looks right everywhere",
        description: "Layouts respond to the page width, not guesswork.",
      },
      {
        title: "Yours to keep",
        description: "Export clean Next.js or React code and host it anywhere.",
      },
    ],
    { min: 1, max: 12, itemTitle: "title" },
  ),
};

export type FeaturesCardsContent = InferContent<typeof fields>;

export default defineBlock({
  type: "features",
  variant: "features-cards",
  version: 1,
  label: "Card Grid (v1)",
  category: "Features",
  description: "Any number of cards in a responsive grid. Reference block for repeater fields.",
  status: "stable",
  fields,
  component: FeaturesCards,
  design: {
    slots: {
      eyebrow: { fields: ["eyebrow"], label: "Eyebrow", role: "pill" },
      heading: { fields: ["heading"], label: "Heading", role: "heading" },
      intro: { fields: ["intro"], label: "Intro", role: "body" },
      card: { fields: ["items.title","items.description"], label: "Card", role: "card", repeats: true },
      cardTitle: { fields: ["items.title"], label: "Card title", role: "subheading", repeats: true },
      cardText: { fields: ["items.description"], label: "Card text", role: "body", repeats: true },
    },
  },
});
