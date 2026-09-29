import { defineBlock, field, type InferContent } from "@/core/blocks";
import Section from "./Section";
const fields = {heading: field.textarea("Heading", "Selected Work"),
items: field.repeater("Items", { title: field.text("Title", "Title"), body: field.textarea("Text", "Supporting text"), image: field.image("Image", {
  "src": "/block-assets/luxe/work-1.webp",
  "alt": "City on a Hill"
}), action: field.link("Link", {
  "label": "Get in touch",
  "href": "mailto:hello@example.com"
}) }, [
  {
    "title": "City on a Hill",
    "body": "Scalable digital solutions that help companies grow faster.",
    "image": {
      "src": "/block-assets/luxe/work-1.webp",
      "alt": "City on a Hill"
    },
    "action": {
      "label": "Discuss a similar project",
      "href": "mailto:hello@luxedesigns.co.za"
    }
  },
  {
    "title": "Angi’s Cleaning",
    "body": "A branding and web presence overhaul for a premium cleaning service.",
    "image": {
      "src": "/block-assets/luxe/work-2.webp",
      "alt": "Angi’s Cleaning"
    },
    "action": {
      "label": "Discuss a similar project",
      "href": "mailto:hello@luxedesigns.co.za"
    }
  },
  {
    "title": "Fuji Bowls",
    "body": "A modern e-commerce platform with a seamless ordering experience.",
    "image": {
      "src": "/block-assets/luxe/work-3.webp",
      "alt": "Fuji Bowls"
    },
    "action": {
      "label": "Discuss a similar project",
      "href": "mailto:hello@luxedesigns.co.za"
    }
  }
], { min: 0, max: 12, itemTitle: "title" })};
export type Content = InferContent<typeof fields>;
export default defineBlock({type:"gallery",variant:"gallery-luxe-work",version:1,label:"Studio · Selected work",category:"Gallery",status:"stable",fields,component:Section,design:{slots:{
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
