import { defineBlock, field, type InferContent } from "@/core/blocks";
import Section from "./Section";
const fields = {heading: field.textarea("Heading", "Words from our clients"),
items: field.repeater("Items", { title: field.text("Title", "Title"), body: field.textarea("Text", "Supporting text"), image: field.image("Image", {
  "src": "/block-assets/luxe/angie.webp",
  "alt": "Angie"
}) }, [
  {
    "title": "Angie · Angi Cleans",
    "body": "They captured the exact eco-chic look I envisioned.",
    "image": {
      "src": "/block-assets/luxe/angie.webp",
      "alt": "Angie"
    }
  }
], { min: 0, max: 12, itemTitle: "title" })};
export type Content = InferContent<typeof fields>;
export default defineBlock({type:"testimonials",variant:"testimonials-luxe",version:1,label:"Studio · Featured quote",category:"Testimonials",status:"stable",fields,component:Section,design:{slots:{
  "heading": {
    "label": "Heading",
    "role": "heading",
    "fields": [
      "heading"
    ]
  },
  "card": {
    "label": "Item",
    "role": "card",
    "fields": [
      "items.title",
      "items.body",
      "items.image"
    ],
    "repeats": true
  },
  "itemTitle": {
    "label": "Item title",
    "role": "subheading",
    "fields": [
      "items.title"
    ],
    "repeats": true
  },
  "itemBody": {
    "label": "Item body",
    "role": "body",
    "fields": [
      "items.body"
    ],
    "repeats": true
  },
  "itemImage": {
    "label": "Item image",
    "role": "image",
    "fields": [
      "items.image"
    ],
    "repeats": true
  }
}}});
