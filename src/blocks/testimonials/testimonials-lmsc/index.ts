import { defineBlock, field, type InferContent } from "@/core/blocks";
import Section from "./Section";
const fields = {eyebrow: field.text("Eyebrow", "Testimonials"),
showEyebrow: field.boolean("Show eyebrow", true),
heading: field.textarea("Heading", "Trusted by our clients"),
items: field.repeater("Items", { title: field.text("Title", "Title"), body: field.textarea("Text", "Supporting text") }, [
  {
    "title": "Sipho Maseko",
    "body": "LMSC delivered our retail fit-out ahead of schedule and kept communication clear from day one."
  },
  {
    "title": "Aaliyah Naidoo",
    "body": "From planning to handover, the workmanship and site coordination were consistently professional."
  },
  {
    "title": "Daniel Khoza",
    "body": "Their team handled strict compliance requirements without delays and kept our operations running."
  }
], { min: 0, max: 12, itemTitle: "title" })};
export type Content = InferContent<typeof fields>;
export default defineBlock({type:"testimonials",variant:"testimonials-lmsc",version:1,label:"Construction · Client stories",category:"Testimonials",status:"stable",fields,component:Section,design:{slots:{
  "eyebrow": {
    "label": "Eyebrow",
    "role": "pill",
    "fields": [
      "eyebrow"
    ],
    "visibility": "showEyebrow"
  },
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
      "items.body"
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
  }
}}});
