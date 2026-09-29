import { defineBlock, field } from "@/core/blocks";
import GalleryA from "./GalleryA";

export default defineBlock({
  type: "gallery",
  variant: "gallery-a",
  version: 1,
  label: "Grid Layout",
  category: "Gallery",
  status: "legacy",
  fields: {
    title: field.text("Section Title", "Our Work"),
    subtitle: field.text("Subtitle", "A selection of projects we're proud of."),
  },
  component: GalleryA,
  design: {
    slots: {
      heading: { label: "Heading", role: "heading" },
      intro: { label: "Intro", role: "body" },
      image: { label: "Images", role: "image", repeats: true },
    },
  },
});
