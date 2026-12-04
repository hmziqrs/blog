/**
 * 'raw' means no CSS simulation is applied.
 */
export type EmailClient = "gmail" | "outlook" | "raw";

export interface CssRestriction {
  /** CSS property name in kebab-case (e.g. 'position', 'border-radius') */
  property: string;
  reason: string;
  /**
   * If set, only strip the property when the value starts with one of these strings.
   * If undefined, ALL values of this property are restricted.
   */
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
  /**
   * If set, <style> blocks exceeding this character count are removed entirely.
   * Gmail drops style blocks over 8,192 characters.
   */
  styleBlockCharLimit?: number;
}
