import { defineBlock, field } from "@/core/blocks";
import StatsA from "./StatsA";

export default defineBlock({
  type: "stats",
  variant: "stats-a",
  version: 1,
  label: "Stat Strip",
  category: "Stats",
  status: "legacy",
  fields: {
    label: field.text("Label (above stats)", "Trusted by teams worldwide"),
    stat1Value: field.text("Stat 1 Value", "500+"),
    stat1Label: field.text("Stat 1 Label", "Happy Clients"),
    stat2Value: field.text("Stat 2 Value", "99.9%"),
    stat2Label: field.text("Stat 2 Label", "Uptime SLA"),
    stat3Value: field.text("Stat 3 Value", "2M+"),
    stat3Label: field.text("Stat 3 Label", "Requests / Day"),
    stat4Value: field.text("Stat 4 Value", "24/7"),
    stat4Label: field.text("Stat 4 Label", "Support"),
  },
  component: StatsA,
  design: {
    slots: {
      eyebrow: { label: "Label", role: "pill" },
      value: { label: "Stat value", role: "subheading", repeats: true },
      label: { label: "Stat label", role: "body", repeats: true },
    },
  },
});
