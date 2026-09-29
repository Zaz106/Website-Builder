import { defineBlock, field, type InferContent } from "@/core/blocks";
import Section from "./Section";
const fields = {heading: field.textarea("Heading", "Let’s make something great."),
body: field.textarea("Body", "Building scalable digital solutions for modern businesses, crafted with precision."),
showBody: field.boolean("Show body", true),
actions: field.repeater("Actions", { link: field.link("Link", { label: "Get in touch", href: "mailto:hello@example.com" }) }, [
  {
    "link": {
      "label": "Start a conversation",
      "href": "mailto:hello@luxedesigns.co.za"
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
export default defineBlock({type:"footer",variant:"footer-luxe",version:1,label:"Studio · Contact footer",category:"Footer",status:"stable",fields,component:Section,placement:"end",maxPerPage:1,design:{slots:{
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
