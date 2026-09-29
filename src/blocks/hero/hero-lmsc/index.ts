import { defineBlock, field, type InferContent } from "@/core/blocks";
import Section from "./Section";
const fields = {heading: field.textarea("Heading", "Turning Dreams Into Construction"),
body: field.textarea("Body", "We are turning construction dreams into lasting reality — delivering integrated mining, supply, and construction solutions built on quality, safety, and durability."),
showBody: field.boolean("Show body", true),
image: field.image("Image", {
  "src": "/block-assets/lmsc/Home-Hero-Image.webp",
  "alt": "Construction and mining site"
}),
actions: field.repeater("Actions", { link: field.link("Link", { label: "Get in touch", href: "mailto:hello@example.com" }) }, [
  {
    "link": {
      "label": "Explore Projects",
      "href": "#projects"
    }
  }
], { min: 0, max: 4 })};
export type Content = InferContent<typeof fields>;
export default defineBlock({type:"hero",variant:"hero-lmsc",version:1,label:"Construction · Immersive hero",category:"Hero",status:"stable",fields,component:Section,design:{slots:{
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
    ]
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
