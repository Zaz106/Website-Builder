import { defineBlock, field } from "@/core/blocks";
import LogoBannerA from "./LogoBannerA";

export default defineBlock({
  type: "logobanner",
  variant: "logobanner-a",
  version: 1,
  label: "Logo Trust Band",
  category: "Logo banner",
  status: "legacy",
  fields: {
    label: field.text("Label text", "Trusted by leading companies"),
    logo1: field.text("Company 1", "Stripe"),
    logo2: field.text("Company 2", "Vercel"),
    logo3: field.text("Company 3", "Linear"),
    logo4: field.text("Company 4", "Supabase"),
    logo5: field.text("Company 5", "Figma"),
    logo6: field.text("Company 6", "Notion"),
  },
  component: LogoBannerA,
  design: {
    root: { spacing: false },
    slots: {
      eyebrow: { label: "Label", role: "pill" },
      logo: { label: "Logos", role: "subheading", repeats: true },
    },
  },
});
