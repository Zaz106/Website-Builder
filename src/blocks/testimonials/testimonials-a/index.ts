import { defineBlock, field } from "@/core/blocks";
import TestimonialsA from "./TestimonialsA";

export default defineBlock({
  type: "testimonials",
  variant: "testimonials-a",
  version: 1,
  label: "Three Column",
  category: "Testimonials",
  status: "legacy",
  fields: {
    title: field.text("Section Title", "What people are saying"),
    quote1: field.textarea(
      "Quote 1",
      "This builder completely transformed how we approach our web presence.",
    ),
    author1: field.text("Author 1", "Alex Chen"),
    role1: field.text("Role 1", "Founder, Pixel Co"),
    quote2: field.textarea(
      "Quote 2",
      "The attention to detail is remarkable. Best tool I've used in years.",
    ),
    author2: field.text("Author 2", "Sarah Kim"),
    role2: field.text("Role 2", "Designer, Studio M"),
    quote3: field.textarea(
      "Quote 3",
      "Saved our team weeks of development time. Absolutely worth it.",
    ),
    author3: field.text("Author 3", "James Okoro"),
    role3: field.text("Role 3", "CTO, Launchpad"),
  },
  component: TestimonialsA,
  design: {
    slots: {
      heading: { label: "Heading", role: "heading" },
      card: { label: "Card", role: "card", repeats: true },
      quote: { label: "Quote", role: "body", repeats: true },
      name: { label: "Name", role: "subheading", repeats: true },
      role: { label: "Role", role: "body", repeats: true },
    },
  },
});
