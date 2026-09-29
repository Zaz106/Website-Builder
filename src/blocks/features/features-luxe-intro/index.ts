import { defineBlock, field, type InferContent } from "@/core/blocks";
import Section from "./Section";
const fields = {heading: field.textarea("Heading", "Building the Future of Digital Experiences"),
body: field.textarea("Body", "At Luxe, we combine technology with intuitive design to transform your vision into a scalable, high-performance reality."),
showBody: field.boolean("Show body", true),
image: field.image("Image", {
  "src": "/block-assets/luxe/feature.webp",
  "alt": "Forest landscape"
}),
showImage: field.boolean("Show image", true),
actions: field.repeater("Actions", { link: field.link("Link", { label: "Get in touch", href: "mailto:hello@example.com" }) }, [
  {
    "link": {
      "label": "Watch our introduction",
      "href": "https://www.youtube.com/watch?v=xnOwOBYaA3w"
    }
  }
], { min: 0, max: 4 })};
export type Content = InferContent<typeof fields>;
export default defineBlock({type:"features",variant:"features-luxe-intro",version:1,label:"Studio · Introduction",category:"Features",status:"stable",fields,component:Section,design:{slots:{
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
