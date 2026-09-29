import { defineBlock, field, type InferContent } from "@/core/blocks";
import HeroMedia from "./HeroMedia";

const fields = {
  eyebrow: field.text("Eyebrow", "New release"),
  showEyebrow: field.boolean("Show eyebrow", true),
  heading: field.textarea("Heading", "Launch a site you're\nproud of in an afternoon"),
  body: field.textarea(
    "Body",
    "Pick a layout, write your story and publish. Every section adapts to phones, tablets and wide screens automatically.",
  ),
  showBody: field.boolean("Show body", true),
  primary: field.link("Primary button", { label: "Get started", href: "#" }),
  secondary: field.link("Secondary button", { label: "See examples", href: "#" }),
  showSecondary: field.boolean("Show secondary button", true),
  image: field.image("Image", {
    src: "https://images.unsplash.com/photo-1497366216548-37526070297c?auto=format&fit=crop&w=1600&q=80",
    alt: "Bright modern office with plants",
  }),
  showImage: field.boolean("Show image", true),
  layout: field.select(
    "Image position",
    "imageRight",
    [
      { value: "imageRight", label: "Right" },
      { value: "imageLeft", label: "Left" },
      { value: "stacked", label: "Below" },
    ],
    { tab: "design" },
  ),
};

export type HeroMediaContent = InferContent<typeof fields>;

export default defineBlock({
  type: "hero",
  variant: "hero-media",
  version: 1,
  label: "Media Split",
  category: "Hero",
  description:
    "Headline, supporting copy, two buttons and an image. Reference block for the v1 contract.",
  status: "stable",
  fields,
  component: HeroMedia,
  design: {
    slots: {
      eyebrow: { fields: ["eyebrow"], visibility: "showEyebrow", label: "Eyebrow", role: "pill" },
      heading: { fields: ["heading"], label: "Heading", role: "heading" },
      body: { fields: ["body"], visibility: "showBody", label: "Body text", role: "body" },
      primary: { fields: ["primary"], label: "Primary button", role: "button", variant: "filled" },
      secondary: {
        fields: ["secondary"],
        visibility: "showSecondary",
        label: "Secondary button",
        role: "button",
        variant: "ghost",
      },
      media: { fields: ["image"], visibility: "showImage", label: "Image", role: "image" },
    },
  },
});
