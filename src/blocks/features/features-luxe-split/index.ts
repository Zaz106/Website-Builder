import { defineBlock, field, type InferContent } from "@/core/blocks";
import Section from "./Section";
const fields = {heading: field.textarea("Heading", "What Makes Us Different"),
body: field.textarea("Body", "We focus on clean design, scalable architecture, and reliable performance — delivering solutions that last and grow with your business."),
showBody: field.boolean("Show body", true),
image: field.image("Image", {
  "src": "/block-assets/luxe/feature.webp",
  "alt": "Foggy forest landscape"
}),
showImage: field.boolean("Show image", true),
actions: field.repeater("Actions", { link: field.link("Link", { label: "Get in touch", href: "mailto:hello@example.com" }) }, [
  {
    "link": {
      "label": "Learn More",
      "href": "#about"
    }
  }
], { min: 0, max: 4 })};
export type Content = InferContent<typeof fields>;
export default defineBlock({type:"features",variant:"features-luxe-split",version:1,label:"Studio · Difference",category:"Features",status:"stable",fields,component:Section,design:{slots:{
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
  "image": {
    "label": "Image",
    "role": "image",
    "fields": [
      "image"
    ],
    "visibility": "showImage"
  },
  "action": {
    "label": "Action",
    "role": "button",
    "variant": "filled",
    "fields": [
      "actions.link"
    ],
    "repeats": true
  }
}}});
