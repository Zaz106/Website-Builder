import { defineBlock, field } from "@/core/blocks";
import FAQC from "./FAQC";

export default defineBlock({
  type: "faq",
  variant: "faq-c",
  version: 1,
  label: "Centered Accordion",
  category: "FAQ",
  status: "legacy",
  fields: {
    heading: field.text("Heading", "Frequently Asked Questions"),
    subtitle: field.textarea("Subtitle", "Everything you need to know about working with us."),
    q1: field.text("Question 1", "What services do you offer?"),
    a1: field.textarea(
      "Answer 1",
      "We specialize in building custom web applications, mobile apps, and robust backend systems tailored to scale with your business.",
    ),
    q2: field.text("Question 2", "How long does a typical project take?"),
    a2: field.textarea(
      "Answer 2",
      "Project timelines vary depending on complexity. A standard website might take 4-6 weeks, while complex applications can take 3-6 months.",
    ),
    q3: field.text("Question 3", "What is your typical tech stack?"),
    a3: field.textarea(
      "Answer 3",
      "We primarily work with Next.js, TypeScript, and Node.js for scalability, though we choose the best tools for each project.",
    ),
    q4: field.text("Question 4", "Do you offer ongoing maintenance and support?"),
    a4: field.textarea(
      "Answer 4",
      "Yes, we provide flexible support and hosting plans to ensure your digital products stay secure, up-to-date, and high-performing.",
    ),
    q5: field.text("Question 5", "Can you help with app store submissions?"),
    a5: field.textarea(
      "Answer 5",
      "Absolutely. We handle the entire deployment process, including Apple App Store and Google Play Store submissions.",
    ),
    q6: field.text("Question 6", "How do you handle project security?"),
    a6: field.textarea(
      "Answer 6",
      "Security is built into our architecture from day one. We follow industry best practices for data encryption and secure authentication.",
    ),
  },
  component: FAQC,
  runtime: "interactive",
  design: {
    slots: {
      heading: { label: "Heading", role: "heading" },
      intro: { label: "Intro", role: "body" },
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
        ...[1, 2, 3, 4, 5, 6].map((n) => ({ value: String(n), label: String(n) })),
      ],
    },
  },
  behaviours: [
    { trigger: "question", event: "click", effect: "Opens and closes its answer", state: "open" },
  ],
});
