import { defineBlock, field } from "@/core/blocks";
import GalleryB from "./GalleryB";

export default defineBlock({
  type: "gallery",
  variant: "gallery-b",
  version: 1,
  label: "Masonry",
  category: "Gallery",
  status: "legacy",
  fields: {
    title: field.text("Section Title", "Selected Work"),
    item1Title: field.text("Project 1 Name", "Brand Refresh"),
    item1Cat: field.text("Project 1 Category", "Branding"),
    item2Title: field.text("Project 2 Name", "Mobile App"),
    item2Cat: field.text("Project 2 Category", "Development"),
    item3Title: field.text("Project 3 Name", "E-Commerce"),
    item3Cat: field.text("Project 3 Category", "Web Design"),
    item4Title: field.text("Project 4 Name", "Dashboard"),
    item4Cat: field.text("Project 4 Category", "UI/UX"),
  },
  component: GalleryB,
  design: {
    slots: {
      heading: { label: "Heading", role: "heading" },
      image: { label: "Images", role: "image", repeats: true },
      category: { label: "Project category", role: "pill", repeats: true },
      itemTitle: { label: "Project name", role: "subheading", repeats: true },
    },
  },
});
