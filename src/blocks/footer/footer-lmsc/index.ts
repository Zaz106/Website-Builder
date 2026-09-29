import { defineBlock, field, type InferContent } from "@/core/blocks";
import Section from "./Section";
const fields = {heading: field.textarea("Heading", "Lekanka MSC"),
body: field.textarea("Body", "Integrated mining, supply and construction solutions."),
showBody: field.boolean("Show body", true),
actions: field.repeater("Actions", { link: field.link("Link", { label: "Get in touch", href: "mailto:hello@example.com" }) }, [
  {
    "link": {
      "label": "Email us",
      "href": "mailto:info@lekankamsc.co.za"
    }
  },
  {
    "link": {
      "label": "Back to top",
      "href": "#top"
    }
  }
], { min: 0, max: 4 })};
export type Content = InferContent<typeof fields>;
export default defineBlock({type:"footer",variant:"footer-lmsc",version:1,label:"Construction · Footer",category:"Footer",status:"stable",fields,component:Section,placement:"end",maxPerPage:1,design:{slots:{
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
