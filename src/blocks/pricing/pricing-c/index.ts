import { defineBlock, field } from "@/core/blocks";
import PricingC from "./PricingC";

export default defineBlock({
  type: "pricing",
  variant: "pricing-c",
  version: 1,
  label: "Feature Cards",
  category: "Pricing",
  status: "legacy",
  fields: {
    heading: field.text("Heading", "Pricing"),
    subtitle: field.textarea(
      "Subtitle",
      "Simple, transparent pricing for every stage of your business.",
    ),
    plan1Label: field.text("Plan 1 Label", "STARTER"),
    plan1Name: field.text("Plan 1 Name", "Website Development"),
    plan1Price: field.text("Plan 1 Price", "$2,500"),
    plan1Desc: field.text(
      "Plan 1 Description",
      "Perfect for businesses looking for a professional online presence.",
    ),
    plan1Features: field.commaList(
      "Plan 1 Features",
      "Custom Design, Responsive Layout, SEO Optimized, CMS Integration, 3 Revisions",
    ),
    plan2Label: field.text("Plan 2 Label", "PROFESSIONAL"),
    plan2Name: field.text("Plan 2 Name", "App Development"),
    plan2Price: field.text("Plan 2 Price", "$8,000"),
    plan2Desc: field.text(
      "Plan 2 Description",
      "Full-scale application development for iOS, Android, or web platforms.",
    ),
    plan2Features: field.commaList(
      "Plan 2 Features",
      "Cross-Platform, Custom Backend, User Authentication, Push Notifications, Analytics Dashboard, Ongoing Support",
    ),
    plan3Label: field.text("Plan 3 Label", "ESSENTIAL"),
    plan3Name: field.text("Plan 3 Name", "Hosting & Maintenance"),
    plan3Price: field.text("Plan 3 Price", "$50/mo"),
    plan3Desc: field.text(
      "Plan 3 Description",
      "Reliable hosting and ongoing maintenance to keep your product running smoothly.",
    ),
    plan3Features: field.commaList(
      "Plan 3 Features",
      "99.9% Uptime, SSL Certificate, Daily Backups, Performance Monitoring",
    ),
    btnText: field.text("Button Text", "Get Started"),
  },
  component: PricingC,
  design: {
    slots: {
      heading: { label: "Heading", role: "heading" },
      intro: { label: "Intro", role: "body" },
      card: { label: "Card", role: "card", repeats: true },
      featuredCard: { label: "Featured card", role: "card" },
      planLabel: { label: "Plan label", role: "pill", repeats: true },
      price: { label: "Price", role: "subheading", repeats: true },
      description: { label: "Description", role: "body", repeats: true },
      feature: { label: "Feature", role: "body", repeats: true },
      button: { label: "Button", role: "button", repeats: true, variant: "filled" },
      featuredButton: { label: "Featured button", role: "button", variant: "filled" },
    },
  },
});
