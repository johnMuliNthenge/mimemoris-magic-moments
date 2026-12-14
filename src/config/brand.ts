// One place for the product name and site address. Change these to rename
// the app; index.html and the PWA manifest read them at build time too.
export const BRAND = {
  name: "Mimemora",
  tagline: "keep your family's memories in one place",
  shortDescription:
    "Save your memories as words, photos, voice notes and video, and look back on them any time.",
  siteUrl: "https://mimemora.pages.dev",
  themeColor: "#e8623a",
} as const;

export const APP_NAME: string = BRAND.name;
