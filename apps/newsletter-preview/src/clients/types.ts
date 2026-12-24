export type EmailClient = "gmail" | "outlook" | "raw";

export interface CssRestriction {
  property: string;
  reason: string;
  unsupportedValues?: string[];
}

export interface ClientConfig {
  id: EmailClient;
  name: string;
  version: string;
  cssRestrictions: CssRestriction[];
  stripExternalStylesheets?: boolean;
  stripAtImport?: boolean;
  stripFontFace?: boolean;
  stripMediaQueries?: boolean;
  // why: Gmail drops entire <style> blocks exceeding 8,192 characters.
  styleBlockCharLimit?: number;
}
