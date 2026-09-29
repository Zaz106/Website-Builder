import { defineBlock, field, type InferContent } from "@/core/blocks";
import Section from "./Section";
const fields = {heading: field.textarea("Heading", "Let’s build something that lasts"),
body: field.textarea("Body", "Tell us about your next mining, supply or construction project."),
showBody: field.boolean("Show body", true),
actions: field.repeater("Actions", { link: field.link("Link", { label: "Get in touch", href: "mailto:hello@example.com" }) }, [
  {
    "link": {
      "label": "Discuss Your Project",
      "href": "mailto:info@lekankamsc.co.za"
    }
  }
], { min: 0, max: 4 })};
export type Content = InferContent<typeof fields>;
export default defineBlock({type:"cta",variant:"cta-lmsc",version:1,label:"Construction · Project invitation",category:"Cta",status:"stable",fields,component:Section,design:{slots:{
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
    "variant": "filled",
    "fields": [
      "actions.link"
    ],
    "repeats": true
  }
}}});
