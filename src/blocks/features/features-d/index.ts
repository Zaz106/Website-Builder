import { defineBlock, field } from "@/core/blocks";
import FeatureD from "./FeatureD";

export default defineBlock({
  type: "features",
  variant: "features-d",
  version: 1,
  label: "Service List",
  category: "Features",
  status: "legacy",
  fields: {
    badge: field.text("Badge Text", "Services"),
    heading: field.textarea("Heading", "Tailored Solutions For\nYour Needs"),
    subtitle: field.textarea(
      "Subtitle",
      "From client-ready app interfaces to user-friendly websites, our team is focused on delivering excellence.",
    ),
    svc1Title: field.text("Service 1 Title", "Mobile & Website Design"),
    svc1Desc: field.textarea(
      "Service 1 Description",
      "We design beautiful, conversion-focused interfaces for every screen. Each layout is built for clarity, branding alignment and a seamless user journey.",
    ),
    svc2Title: field.text("Service 2 Title", "Website Development"),
    svc2Desc: field.textarea(
      "Service 2 Description",
      "We develop fast, responsive web applications leveraging modern frameworks to deliver maintainable, scalable code.",
    ),
    svc3Title: field.text("Service 3 Title", "Brand Guideline"),
    svc3Desc: field.textarea(
      "Service 3 Description",
      "We craft detailed brand guidelines that give you a consistent, professional identity across every touchpoint.",
    ),
    svc4Title: field.text("Service 4 Title", "Product Design"),
    svc4Desc: field.textarea(
      "Service 4 Description",
      "From concept to finished product, we design purposeful digital tools that solve real problems for your users.",
    ),
  },
  component: FeatureD,
  design: {
    slots: {
      badge: { label: "Badge", role: "pill" },
      heading: { label: "Heading", role: "heading" },
      intro: { label: "Intro", role: "body" },
      serviceTitle: { label: "Service title", role: "subheading", repeats: true },
      serviceText: { label: "Service text", role: "body", repeats: true },
    },
  },
});
