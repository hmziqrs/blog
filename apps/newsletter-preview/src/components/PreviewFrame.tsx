import type { EmailClient } from "#src/clients/types";
import { getDarkModeCss } from "#src/utils/dark-mode";

interface PreviewFrameProps {
  html: string;
  client: EmailClient;
  darkMode: boolean;
  width: number;
  deviceType: "mobile" | "desktop";
}

export function PreviewFrame({ html, client, darkMode, width, deviceType }: PreviewFrameProps) {
  const darkModeCss = getDarkModeCss(client, darkMode);
  const srcDoc = darkModeCss ? `${html}\n<style>\n${darkModeCss}\n</style>` : html;
  const height = deviceType === "mobile" ? 700 : 800;
  let background = "#ffffff";
  if (darkMode) {
    background = client === "outlook" ? "#1e1e1e" : "#1a1a1a";
  }

  return (
    <iframe
      title="Email Preview"
      sandbox="allow-same-origin"
      srcDoc={srcDoc}
      style={{
        width: `${width}px`,
        height: `${height}px`,
        border: "none",
        background,
        display: "block",
      }}
    />
  );
}
