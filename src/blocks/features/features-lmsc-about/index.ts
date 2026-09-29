import { defineBlock, field, type InferContent } from "@/core/blocks";
import Section from "./Section";
const fields = {eyebrow: field.text("Eyebrow", "About Us"),
showEyebrow: field.boolean("Show eyebrow", true),
heading: field.textarea("Heading", "Core Services Provided and Specialisations"),
body: field.textarea("Body", "We pride ourselves on offering integrated mining, supply, and construction solutions. From the initial planning stages to the final handover, our team ensures every project meets the highest standards of excellence.\n\nWhether it is commercial construction, industrial development, resource extraction, or large-scale civil engineering, our specialisations allow us to tackle complex challenges head-on."),
showBody: field.boolean("Show body", true),
image: field.image("Image", {
  "src": "/block-assets/lmsc/Home-AboutUs-Image.webp",
  "alt": "Integrated construction project"
}),
showImage: field.boolean("Show image", true)};
export type Content = InferContent<typeof fields>;
export default defineBlock({type:"features",variant:"features-lmsc-about",version:1,label:"Construction · About",category:"Features",status:"stable",fields,component:Section,design:{slots:{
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
  }
}}});
