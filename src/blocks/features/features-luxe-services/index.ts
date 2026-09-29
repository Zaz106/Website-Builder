import { defineBlock, field, type InferContent } from "@/core/blocks";
import Section from "./Section";
const fields = {heading: field.textarea("Heading", "Our Services"),
body: field.textarea("Body", "Custom digital solutions designed to scale with your business."),
showBody: field.boolean("Show body", true),
items: field.repeater("Items", { title: field.text("Title", "Title"), body: field.textarea("Text", "Supporting text"), image: field.image("Image", {
  "src": "/block-assets/luxe/service-1.webp",
  "alt": "We craft clean user experiences"
}), action: field.link("Link", {
  "label": "Get in touch",
  "href": "mailto:hello@example.com"
}) }, [
  {
    "title": "We craft clean user experiences",
    "body": "High-performance websites and platforms built for speed, security, and scalability.",
    "image": {
      "src": "/block-assets/luxe/service-1.webp",
      "alt": "We craft clean user experiences"
    },
    "action": {
      "label": "Explore More",
      "href": "mailto:hello@luxedesigns.co.za"
    }
  },
  {
    "title": "We build secure & scalable systems",
    "body": "Intuitive, user-friendly mobile apps for iOS and Android.",
    "image": {
      "src": "/block-assets/luxe/service-2.webp",
      "alt": "We build secure & scalable systems"
    },
    "action": {
      "label": "Explore More",
      "href": "mailto:hello@luxedesigns.co.za"
    }
  },
  {
    "title": "We deploy and maintain",
    "body": "Robust backend systems and APIs that power modern applications.",
    "image": {
      "src": "/block-assets/luxe/service-3.webp",
      "alt": "We deploy and maintain"
    },
    "action": {
      "label": "Explore More",
      "href": "mailto:hello@luxedesigns.co.za"
    }
  }
], { min: 0, max: 12, itemTitle: "title" })};
export type Content = InferContent<typeof fields>;
export default defineBlock({type:"features",variant:"features-luxe-services",version:1,label:"Studio · Services",category:"Features",status:"stable",fields,component:Section,design:{slots:{
  "heading": {
    "label": "Heading",
    "role": "heading",
    "fields": [
      "heading"
    ]
  },
  "body": {
    "label": "Body",
    "role": "body",
    "fields": [
      "body"
    ],
    "visibility": "showBody"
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
