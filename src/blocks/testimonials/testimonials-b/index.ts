import { defineBlock, field } from "@/core/blocks";
import TestimonialsB from "./TestimonialsB";

export default defineBlock({
  type: "testimonials",
  variant: "testimonials-b",
  version: 1,
  label: "Single Column",
  category: "Testimonials",
  status: "legacy",
  fields: {
    title: field.text("Section Title", "Client Stories"),
    quote1: field.textarea(
      "Quote 1",
      "They delivered beyond our expectations. The attention to craft is unmatched.",
    ),
    author1: field.text("Author 1", "Maria Reynolds"),
    role1: field.text("Role 1", "CEO, Vortex Labs"),
    quote2: field.textarea(
      "Quote 2",
      "Working with this team felt like having an in-house design department.",
    ),
    author2: field.text("Author 2", "Tom Bradley"),
    role2: field.text("Role 2", "Head of Product, Arc"),
  },
  component: TestimonialsB,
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
