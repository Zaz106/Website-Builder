import { defineBlock, field } from "@/core/blocks";
import PricingB from "./PricingB";

export default defineBlock({
  type: "pricing",
  variant: "pricing-b",
  version: 1,
  label: "Featured Card",
  category: "Pricing",
  status: "legacy",
  fields: {
    title: field.text("Section Title", "Simple, transparent pricing"),
    subtitle: field.text("Subtitle", "No hidden fees. Cancel anytime."),
    plan1Name: field.text("Plan 1 Name", "Basic"),
    plan1Price: field.text("Plan 1 Price", "$29"),
    plan1Features: field.commaList(
      "Plan 1 Features",
      "Up to 3 pages, Mobile responsive, Basic SEO, Email support",
    ),
    plan2Name: field.text("Plan 2 Name", "Growth"),
    plan2Price: field.text("Plan 2 Price", "$79"),
    plan2Features: field.commaList(
      "Plan 2 Features",
      "Up to 15 pages, Advanced SEO, Analytics dashboard, Priority support, Custom integrations",
    ),
    plan3Name: field.text("Plan 3 Name", "Scale"),
    plan3Price: field.text("Plan 3 Price", "$149"),
    plan3Features: field.commaList(
      "Plan 3 Features",
      "Unlimited pages, Dedicated account manager, Custom API access, White-label option, SLA guarantee, 24/7 phone support",
    ),
    btnText: field.text("Button Text", "Get Started"),
  },
  component: PricingB,
  design: {
    slots: {
      heading: { label: "Heading", role: "heading" },
      intro: { label: "Intro", role: "body" },
      card: { label: "Card", role: "card", repeats: true },
      featuredCard: { label: "Featured card", role: "card" },
      badge: { label: "Badge", role: "pill" },
      plan: { label: "Plan name", role: "subheading", repeats: true },
      price: { label: "Price", role: "subheading", repeats: true },
      feature: { label: "Feature", role: "body", repeats: true },
      button: { label: "Button", role: "button", repeats: true, variant: "filled" },
      featuredButton: { label: "Featured button", role: "button", variant: "filled" },
    },
  },
});
