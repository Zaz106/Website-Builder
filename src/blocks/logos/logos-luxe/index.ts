import { defineBlock, field, type InferContent } from "@/core/blocks";
import Section from "./Section";
const fields = {heading: field.textarea("Heading", "Tools we work with"),
items: field.repeater("Items", { title: field.text("Title", "Title") }, [
  {
    "title": "NEXT.JS"
  },
  {
    "title": "REACT"
  },
  {
    "title": "FIGMA"
  },
  {
    "title": "STRIPE"
  },
  {
    "title": "VERCEL"
  },
  {
    "title": "AFFINITY"
  }
], { min: 0, max: 12, itemTitle: "title" })};
export type Content = InferContent<typeof fields>;
export default defineBlock({type:"logos",variant:"logos-luxe",version:1,label:"Studio · Technology names",category:"Logos",status:"stable",fields,component:Section,design:{slots:{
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
      "items.title"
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
  }
}}});
