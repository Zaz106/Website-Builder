import { defineBlock, field, type InferContent } from "@/core/blocks";
import Section from "./Section";
const fields = {heading: field.textarea("Heading", "Solutions for your next chapter"),
body: field.textarea("Body", "Choose the support your business needs."),
showBody: field.boolean("Show body", true),
items: field.repeater("Items", { title: field.text("Title", "Title"), body: field.textarea("Text", "Supporting text"), action: field.link("Link", {
  "label": "Get in touch",
  "href": "mailto:hello@example.com"
}), detail: field.text("Price / detail", "Custom quote", { ai: false }) }, [
  {
    "title": "Websites",
    "body": "Design and development for your business.\nResponsive layouts\nPerformance foundations",
    "detail": "Let’s talk",
    "action": {
      "label": "Discuss a website",
      "href": "mailto:hello@luxedesigns.co.za"
    }
  },
  {
    "title": "Applications",
    "body": "Purpose-built digital products.\nProduct design\nDevelopment and delivery",
    "detail": "Custom quote",
    "action": {
      "label": "Discuss an app",
      "href": "mailto:hello@luxedesigns.co.za"
    }
  },
  {
    "title": "Hosting",
    "body": "A reliable home for your website.\nManaged hosting\nOngoing support",
    "detail": "R299.99 / month",
    "action": {
      "label": "Discuss hosting",
      "href": "mailto:hello@luxedesigns.co.za"
    }
  }
], { min: 0, max: 12, itemTitle: "title" })};
export type Content = InferContent<typeof fields>;
export default defineBlock({type:"pricing",variant:"pricing-luxe",version:1,label:"Studio · Service pricing",category:"Pricing",status:"stable",fields,component:Section,design:{slots:{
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
      "items.action",
      "items.detail"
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
  "itemAction": {
    "label": "Item action",
    "role": "button",
    "fields": [
      "items.action"
    ],
    "repeats": true,
    "variant": "link"
  },
  "itemDetail": {
    "label": "Item detail",
    "role": "subheading",
    "fields": [
      "items.detail"
    ],
    "repeats": true
  }
}}});
