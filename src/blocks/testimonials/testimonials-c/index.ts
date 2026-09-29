import { defineBlock, field } from "@/core/blocks";
import TestimonialsC from "./TestimonialsC";

export default defineBlock({
  type: "testimonials",
  variant: "testimonials-c",
  version: 1,
  label: "Carousel",
  category: "Testimonials",
  status: "legacy",
  fields: {
    badge: field.text("Badge Text", "Testimonials"),
    title: field.textarea("Section Title", "What Fast-Growing Teams\nSay About Us"),
    quote1: field.textarea(
      "Quote 1",
      "Is The First Product I've Seen That Customers The Demo Experience They Demand. This Is What Modern GTM Looks Like.",
    ),
    author1: field.text("Author 1", "Brennan Burke"),
    role1: field.text("Role 1", "CEO, Hyperspell"),
    quote2: field.textarea(
      "Quote 2",
      "Hobbes Dramatically Speeds Up Our Process By Getting To A Demo Immediately. It's Far More Engaging And Relevant Than Scrolling Through A Website.",
    ),
    author2: field.text("Author 2", "Han Gu"),
    role2: field.text("Role 2", "Co-Founder & CTO, Palate Insights"),
    quote3: field.textarea(
      "Quote 3",
      "Hobbes Materially Accelerates And Strengthens Our Sales Process To Deliver Deep Personal Demos To Those Who May Not Be Ready To Talk.",
    ),
    author3: field.text("Author 3", "Joseph Helmy"),
    role3: field.text("Role 3", "Founder & CEO, Haukvard"),
    quote4: field.textarea(
      "Quote 4",
      "We replaced three tools with one. The workflow improvement alone paid for itself within the first month of onboarding.",
    ),
    author4: field.text("Author 4", "Lena Torres"),
    role4: field.text("Role 4", "VP Product, Astra Labs"),
    quote5: field.textarea(
      "Quote 5",
      "Our conversion rate jumped 40% after switching. The product just understands what modern teams need to move quickly.",
    ),
    author5: field.text("Author 5", "Marcus Reid"),
    role5: field.text("Role 5", "Head of Growth, Nomad"),
  },
  component: TestimonialsC,
  design: {
    slots: {
      badge: { label: "Badge", role: "pill" },
      heading: { label: "Heading", role: "heading" },
      card: { label: "Card", role: "card", repeats: true },
      quote: { label: "Quote", role: "body", repeats: true },
      name: { label: "Name", role: "subheading", repeats: true },
      role: { label: "Role", role: "body", repeats: true },
    },
  },
});
