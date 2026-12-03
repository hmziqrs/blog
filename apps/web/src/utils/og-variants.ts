/* The link card variants the dev-only /og-lab page draws. */
export const variants = [
  "signed",
  "quiet",
  "quiet-light",
  "drawing",
  "drawing-light",
  "material",
  "material-oxide",
  "material-object",
  "lattice",
  "network",
  "layers",
  "rings",
] as const;
export type Variant = (typeof variants)[number];

/*
 * The cards the dev-only /og-cards page draws on the signed template. A post
 * card names how the cover joins the card; a page card names the page and
 * its art.
 */
export const postCards = {
  // P5 and its family: the cover blurred under frosted glass.
  frosted: { layout: "frosted" },
  "frosted-clear": { layout: "frosted", frost: { fill: "26%", blur: "18px" } },
  "frosted-deep": { layout: "frosted", frost: { fill: "62%", blur: "48px" } },
  "frosted-smoke": { layout: "frosted", frost: { variant: "smoke", fill: "56%", blur: "32px" } },
  "frosted-tint": { layout: "frosted", frost: { variant: "tint", fill: "62%", blur: "32px" } },
  "frosted-grain": { layout: "frosted", frost: { grain: true } },
  "frosted-detail": { layout: "frosted", frost: { zoom: 1.8, focus: "70% 40%" } },
  "frosted-window": { layout: "frosted-window" },
  "frosted-inset": { layout: "frosted-inset" },
  // Sharp on the right, frosted and fading out on the left.
  fade: { layout: "fade", fade: { from: 38, to: 68, kind: "frost" } },
  "fade-wide": { layout: "fade", fade: { from: 50, to: 80, kind: "frost" } },
  "fade-short": { layout: "fade", fade: { from: 28, to: 55, kind: "frost" } },
  "fade-both": { layout: "fade", fade: { from: 38, to: 72, kind: "both" } },
  "fade-veil": { layout: "fade", fade: { from: 36, to: 72, kind: "veil" } },
  "fade-smoke": {
    layout: "fade",
    frost: { variant: "smoke", fill: "60%", blur: "36px" },
    fade: { from: 38, to: 70, kind: "frost" },
  },
  // The earlier ones, kept to compare.
  "inset-right": { layout: "inset-right" },
  "bleed-right": { layout: "bleed-right" },
} as const;

export const pageCards = {
  "home-rings": { page: "home", art: "rings" },
  "home-rings-big": { page: "home", art: "rings-big" },
  "home-ring-field": { page: "home", art: "ring-field" },
  "home-horizon": { page: "home", art: "horizon" },
  "home-material": { page: "home", art: "material" },
  "home-material-rings": { page: "home", art: "material-rings" },
  "home-material-sharp": { page: "home", art: "material-sharp" },
  "home-black-ice": { page: "home", art: "material-sharp", material: "black-ice" },
  "about-rings": { page: "about", art: "rings" },
  "about-material": { page: "about", art: "material" },
  "tags-rings": { page: "tags", art: "rings" },
  "tags-ring-field": { page: "tags", art: "ring-field" },
  "categories-material-rings": { page: "categories", art: "material-rings" },
  "contact-horizon": { page: "contact", art: "horizon" },
  "contact-material-sharp": { page: "contact", art: "material-sharp", material: "copper-sweep" },
} as const;

export const cardIds = [
  ...Object.keys(postCards).map((id) => `post-${id}`),
  ...Object.keys(pageCards).map((id) => `page-${id}`),
];
