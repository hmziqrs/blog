import type { EmailClient } from "#src/clients/types";

const NONE_CSS = `
  html { background-color: #1a1a1a !important; }
`;

const FULL_INVERSION_CSS = `
  html { background-color: #1a1a1a !important; }
  body { filter: invert(0.9) hue-rotate(180deg) !important; }
  img, video, picture, picture source {
    filter: invert(0.9) hue-rotate(180deg) !important;
  }
`;

const PARTIAL_INVERSION_CSS = `
  html { background-color: #1e1e1e !important; }
  body { filter: invert(0.85) hue-rotate(180deg) !important; }
  img, video, picture, picture source {
    filter: invert(0.85) hue-rotate(180deg) !important;
  }
`;

const darkModeCss: Record<EmailClient, string> = {
  gmail: NONE_CSS,
  outlook: PARTIAL_INVERSION_CSS,
  raw: FULL_INVERSION_CSS,
};

export function getDarkModeCss(client: EmailClient, enabled: boolean): string {
  return enabled ? darkModeCss[client] : "";
}
