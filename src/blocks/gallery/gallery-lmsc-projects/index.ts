import { defineBlock, field, type InferContent } from "@/core/blocks";
import Section from "./Section";
const fields = {eyebrow: field.text("Eyebrow", "Projects"),
showEyebrow: field.boolean("Show eyebrow", true),
heading: field.textarea("Heading", "Take a Look at Our Latest Projects"),
items: field.repeater("Items", { title: field.text("Title", "Title"), body: field.textarea("Text", "Supporting text"), image: field.image("Image", {
  "src": "/block-assets/lmsc/Home-Project-Card1.webp",
  "alt": "Commercial Construction"
}), action: field.link("Link", {
  "label": "Get in touch",
  "href": "mailto:hello@example.com"
}) }, [
  {
    "title": "Commercial Construction",
    "body": "A full-scope commercial build delivered from groundworks through to final handover.",
    "image": {
      "src": "/block-assets/lmsc/Home-Project-Card1.webp",
      "alt": "Commercial Construction"
    },
    "action": {
      "label": "Discuss a project",
      "href": "mailto:info@lekankamsc.co.za"
    }
  },
  {
    "title": "Mining & Extraction Operations",
    "body": "End-to-end resource extraction support, site preparation and operational logistics.",
    "image": {
      "src": "/block-assets/lmsc/Home-Project-Card2.webp",
      "alt": "Mining & Extraction Operations"
    },
    "action": {
      "label": "Discuss a project",
      "href": "mailto:info@lekankamsc.co.za"
    }
  },
  {
    "title": "Civil & Infrastructure Development",
    "body": "Large-scale civil infrastructure with rigorous project controls.",
    "image": {
      "src": "/block-assets/lmsc/Home-Project-Card3.webp",
      "alt": "Civil & Infrastructure Development"
    },
    "action": {
      "label": "Discuss a project",
      "href": "mailto:info@lekankamsc.co.za"
    }
  }
], { min: 0, max: 12, itemTitle: "title" })};
export type Content = InferContent<typeof fields>;
export default defineBlock({type:"gallery",variant:"gallery-lmsc-projects",version:1,label:"Construction · Projects",category:"Gallery",status:"stable",fields,component:Section,design:{slots:{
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
