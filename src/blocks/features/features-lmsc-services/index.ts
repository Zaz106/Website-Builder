import { defineBlock, field, type InferContent } from "@/core/blocks";
import Section from "./Section";
const fields = {eyebrow: field.text("Eyebrow", "What We Do"),
showEyebrow: field.boolean("Show eyebrow", true),
heading: field.textarea("Heading", "What Lekanka MSC Offers"),
items: field.repeater("Items", { title: field.text("Title", "Title"), body: field.textarea("Text", "Supporting text"), image: field.image("Image", {
  "src": "/block-assets/lmsc/Home-WWD-Card1.webp",
  "alt": "Construction and Operations"
}), action: field.link("Link", {
  "label": "Get in touch",
  "href": "mailto:hello@example.com"
}) }, [
  {
    "title": "Construction and Operations",
    "body": "Integrated expertise, reliable delivery and a safety-first approach.",
    "image": {
      "src": "/block-assets/lmsc/Home-WWD-Card1.webp",
      "alt": "Construction and Operations"
    },
    "action": {
      "label": "Enquire about this service",
      "href": "mailto:info@lekankamsc.co.za"
    }
  },
  {
    "title": "Mining and Resource Extraction",
    "body": "Integrated expertise, reliable delivery and a safety-first approach.",
    "image": {
      "src": "/block-assets/lmsc/Home-WWD-Card2.webp",
      "alt": "Mining and Resource Extraction"
    },
    "action": {
      "label": "Enquire about this service",
      "href": "mailto:info@lekankamsc.co.za"
    }
  },
  {
    "title": "Safety, Environmental, and Regulatory",
    "body": "Integrated expertise, reliable delivery and a safety-first approach.",
    "image": {
      "src": "/block-assets/lmsc/Home-WWD-Card3.webp",
      "alt": "Safety, Environmental, and Regulatory"
    },
    "action": {
      "label": "Enquire about this service",
      "href": "mailto:info@lekankamsc.co.za"
    }
  }
], { min: 0, max: 12, itemTitle: "title" })};
export type Content = InferContent<typeof fields>;
export default defineBlock({type:"features",variant:"features-lmsc-services",version:1,label:"Construction · Services",category:"Features",status:"stable",fields,component:Section,design:{slots:{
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
      "items.body",
      "items.image",
      "items.action"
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
  },
  "itemAction": {
    "label": "Item action",
    "role": "button",
    "fields": [
      "items.action"
    ],
    "repeats": true,
    "variant": "link"
  }
}}});
