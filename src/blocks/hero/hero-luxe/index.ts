import { defineBlock, field, type InferContent } from "@/core/blocks";
import Section from "./Section";
const fields = {heading: field.textarea("Heading", "SOFTWARE — SOLUTIONS"),
body: field.textarea("Body", "We design, develop, and deploy scalable digital products that help companies grow faster and operate smarter."),
showBody: field.boolean("Show body", true),
actions: field.repeater("Actions", { link: field.link("Link", { label: "Get in touch", href: "mailto:hello@example.com" }) }, [
  {
    "link": {
      "label": "Explore More",
      "href": "#about"
    }
  }
], { min: 0, max: 4 })};
export type Content = InferContent<typeof fields>;
export default defineBlock({type:"hero",variant:"hero-luxe",version:1,label:"Studio · Editorial hero",category:"Hero",status:"stable",fields,component:Section,design:{slots:{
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
  "action": {
    "label": "Action",
    "role": "button",
    "variant": "link",
    "fields": [
      "actions.link"
    ],
    "repeats": true
  }
}}});
