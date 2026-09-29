import { defineBlock, field } from "@/core/blocks";
import FAQA from "./FAQA";

export default defineBlock({
  type: "faq",
  variant: "faq-a",
  version: 1,
  label: "Stacked Cards",
  category: "FAQ",
  status: "legacy",
  fields: {
    q1: field.text("Question 1", "How do I get started?"),
    a1: field.textarea(
      "Answer 1",
      "Sign up for a free account and choose a template to begin building your website.",
    ),
    q2: field.text("Question 2", "Can I use my own domain?"),
    a2: field.textarea(
      "Answer 2",
      "Yes, all Pro and Enterprise plans include custom domain support.",
    ),
    q3: field.text("Question 3", "Is there a free trial?"),
    a3: field.textarea(
      "Answer 3",
      "We offer a 14-day free trial on all paid plans, no credit card required.",
    ),
    q4: field.text("Question 4", "Do you offer refunds?"),
    a4: field.textarea("Answer 4", "Yes, we have a 30-day money-back guarantee on all plans."),
  },
  component: FAQA,
  design: {
    slots: {
      heading: { label: "Heading", role: "heading" },
      card: { label: "Card", role: "card", repeats: true },
      question: { label: "Question", role: "subheading", repeats: true },
      answer: { label: "Answer", role: "body", repeats: true },
    },
  },
});
