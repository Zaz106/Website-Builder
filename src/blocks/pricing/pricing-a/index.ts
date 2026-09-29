import { defineBlock, field } from "@/core/blocks";
import PricingA from "./PricingA";

export default defineBlock({
  type: "pricing",
  variant: "pricing-a",
  version: 1,
  label: "Simple Cards",
  category: "Pricing",
  status: "legacy",
  fields: {
    title: field.text("Section Title", "Pricing"),
    plan1Name: field.text("Plan 1 Name", "Starter"),
    plan1Price: field.text("Plan 1 Price", "$19"),
    plan1Desc: field.text("Plan 1 Description", "Perfect for personal projects"),
    plan1Features: field.commaList("Plan 1 Features", "1 Website, Basic Analytics, Email Support"),
    plan2Name: field.text("Plan 2 Name", "Pro"),
    plan2Price: field.text("Plan 2 Price", "$49"),
    plan2Desc: field.text("Plan 2 Description", "For growing businesses"),
    plan2Features: field.commaList(
      "Plan 2 Features",
      "5 Websites, Advanced Analytics, Priority Support, Custom Domain",
    ),
    plan3Name: field.text("Plan 3 Name", "Enterprise"),
    plan3Price: field.text("Plan 3 Price", "$99"),
    plan3Desc: field.text("Plan 3 Description", "For teams at scale"),
    plan3Features: field.commaList(
      "Plan 3 Features",
      "Unlimited Websites, Full Analytics, Dedicated Manager, SLA Guarantee",
    ),
    btnText: field.text("Button Text", "Get Started"),
  },
  component: PricingA,
  design: {
    slots: {
      heading: { label: "Heading", role: "heading" },
      card: { label: "Card", role: "card", repeats: true },
      featuredCard: { label: "Featured card", role: "card" },
      plan: { label: "Plan name", role: "subheading", repeats: true },
      price: { label: "Price", role: "subheading", repeats: true },
      description: { label: "Description", role: "body", repeats: true },
      feature: { label: "Feature", role: "body", repeats: true },
      button: { label: "Button", role: "button", repeats: true, variant: "filled" },
      featuredButton: { label: "Featured button", role: "button", variant: "filled" },
    },
  },
});
