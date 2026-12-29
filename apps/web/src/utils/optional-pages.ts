import type { AboutPageConfig, ContactPageConfig, LegalPageConfig } from "@blog/site";
import { siteConfig } from "#src/config/site";

export type OptionalPageEntry =
  | { page: "about"; config: AboutPageConfig }
  | { page: "contact"; config: ContactPageConfig }
  | { page: "privacy"; config: LegalPageConfig }
  | { page: "terms"; config: LegalPageConfig };

export function getOptionalPages() {
  const optionalPages: OptionalPageEntry[] = [];

  if (siteConfig.pages.about) {
    optionalPages.push({ page: "about", config: siteConfig.pages.about });
  }
  if (siteConfig.pages.contact) {
    optionalPages.push({ page: "contact", config: siteConfig.pages.contact });
  }
  if (siteConfig.pages.privacy) {
    optionalPages.push({ page: "privacy", config: siteConfig.pages.privacy });
  }
  if (siteConfig.pages.terms) {
    optionalPages.push({ page: "terms", config: siteConfig.pages.terms });
  }

  return optionalPages;
}

export function getOptionalPagePaths() {
  return getOptionalPages().map((entry) => ({
    params: { page: entry.page },
    props: entry,
  }));
}
