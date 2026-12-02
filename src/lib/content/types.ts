export const sectionTypes = [
  "hero",
  "story_scroll",
  "problem",
  "features_grid",
  "why_bytex",
  "process_steps",
  "pricing",
  "quote_calculator",
  "portfolio",
  "testimonials",
  "faq",
  "cta_band",
  "rich_text",
  "stats",
  "logos_marquee",
] as const;

export type SectionType = (typeof sectionTypes)[number];
