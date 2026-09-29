import { defineBlock, field } from "@/core/blocks";
import FAQB from "./FAQB";

export default defineBlock({
  type: "faq",
  variant: "faq-b",
  version: 1,
  label: "Accordion",
  category: "FAQ",
  status: "legacy",
  fields: {
    title: field.textarea("Section Title", "Questions?\nWe've got answers."),
    q1: field.text("Question 1", "What is included in the free trial?"),
    a1: field.textarea(
      "Answer 1",
      "Full access to all features for 14 days. No credit card required.",
    ),
    q2: field.text("Question 2", "Can I cancel at any time?"),
    a2: field.textarea(
      "Answer 2",
      "Absolutely. There are no long-term contracts and you can cancel with one click.",
    ),
    q3: field.text("Question 3", "Do you offer custom plans?"),
    a3: field.textarea(
      "Answer 3",
      "Yes — for teams of 10+ we can create a bespoke package tailored to your needs.",
    ),
    q4: field.text("Question 4", "How do I migrate my existing site?"),
    a4: field.textarea(
      "Answer 4",
      "Our onboarding team will handle the full migration at no extra cost.",
    ),
    q5: field.text("Question 5", "Is there a setup fee?"),
    a5: field.textarea(
      "Answer 5",
      "No setup fees on any plan. You only pay the monthly or annual subscription.",
    ),
  },
  component: FAQB,
  runtime: "interactive",
  design: {
    slots: {
      heading: { label: "Heading", role: "heading" },
      item: { label: "Item", role: "card", repeats: true },
      question: { label: "Question", role: "subheading", repeats: true },
      answer: { label: "Answer", role: "body", repeats: true },
    },
  },
  states: {
    open: {
      label: "Open question",
      options: [
        { value: "none", label: "None" },
        ...[1, 2, 3, 4, 5].map((n) => ({ value: String(n), label: String(n) })),
      ],
    },
  },
  behaviours: [
    { trigger: "question", event: "click", effect: "Opens and closes its answer", state: "open" },
  ],
});
