import { localMediaReplacements, resolveReplacement } from "./media-pipeline.ts";

export type Head = (url: string, init: { method: "HEAD" }) => Promise<{ ok: boolean; status: number }>;

type EmailImages = { html: string; contentDir: string; siteUrl: string; mediaUrl: string; head: Head };

const ALREADY_HOSTED = /^(?:https?:|data:|cid:)/i;
const FIT_WIDTH = "max-width:100%;height:auto;";

function hostedUrl(src: string, { siteUrl, mediaUrl }: EmailImages, media: Map<string, string>): string {
  if (src.startsWith("/")) return new URL(src, siteUrl).href;
  if (!mediaUrl) throw new Error(`R2_PUBLIC_URL is required to send an issue with the local image "${src}"`);
  const url = resolveReplacement(decodeURI(src), media);
  if (!url) throw new Error(`Image "${src}" is not in content/newsletters/media or content/posts/media`);
  return new URL(url).href;
}

export async function hostEmailImages(options: EmailImages): Promise<string> {
  const media = localMediaReplacements(options.contentDir, options.mediaUrl);
  const rewritten = new Set<string>();
  const html = new HTMLRewriter()
    .on("img", {
      element(image) {
        if (!image.hasAttribute("style")) image.setAttribute("style", FIT_WIDTH);
        const src = image.getAttribute("src") ?? "";
        if (ALREADY_HOSTED.test(src)) return;
        const url = hostedUrl(src, options, media);
        rewritten.add(url);
        image.setAttribute("src", url);
      },
    })
    .transform(options.html);

  await Promise.all(
    [...rewritten].map(async (url) => {
      const { ok, status } = await options.head(url, { method: "HEAD" });
      if (!ok) throw new Error(`${url} returned HTTP ${status}. Run \`bun run media:upload\` before sending.`);
    }),
  );
  return html;
}
