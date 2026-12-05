# Vespervale demo hosting: free source and static-demo options

**Research date:** 3 December 2026. Limits below were checked against provider documentation on that date. Free tiers change, sometimes sharply (Netlify moved to credits in 2025; Replit closed its Starter plan to new builders in November 2026), so re-check before you commit.

## 1. Recommendation

Use **GitHub for source** and **Cloudflare Pages for the live demos**:

- One **public GitHub monorepo** containing all five Vite/Three.js projects, plus a small landing page.
- One **Cloudflare Pages project** built from that repo. Serve the landing page at `/` and the five demos at `/demos/<slug>/`.
- One **GitHub Pages workflow** as a zero-extra-account fallback, publishing the same `dist/` artifact.
- **StackBlitz** links on each demo for editable, browser-based copies. CodeSandbox is a reasonable alternate.

This costs **$0 for hosting**. The only likely cost is a domain name, if you want one.

Why Cloudflare Pages is the primary host:

- Unlimited static requests and bandwidth on every plan, including Free. That matters for Three.js scenes with large GLB, KTX2, or HDRI assets.
- 500 builds per month, 20-minute build timeout, 20,000 files per site, 25 MiB per file, and 100 custom domains per project on Free.
- Builds from public or private Git repositories, with preview deployments for branches and pull requests.
- No API token or repository secret is needed: connect the GitHub repo through Cloudflare's OAuth flow and let Git pushes trigger builds.

Why GitHub Pages is the fallback, not the primary:

- It is free for public repos and needs no second account.
- The limits are workable for five small demos: 1 GB published site, 100 GB/month soft bandwidth, and a 10-minute deployment timeout.
- It has less control over headers, caching, and redirects, and GitHub's terms say Pages is not intended as a free host for an online business, e-commerce site, or SaaS. If Vespervale is commercial, keep Cloudflare Pages as the public host and treat GitHub Pages as a staging/backup mirror only.

Avoid for this job: **Netlify Free** (300 credits/month, about 20 production deploys), **Replit** (no free Starter for new users), **Glitch** (hosting shut down in 2025), and **Bolt.new** (an AI app builder, not a Git-push static host).

## 2. Comparison table

One distinction matters throughout: **source hosting** and **demo hosting** are separate jobs. GitHub and Codeberg store and version source; Cloudflare Pages, GitHub Pages, Netlify, Vercel, Firebase, and Surge serve built files. StackBlitz and CodeSandbox are editors with previews, not source archives or production CDNs.

The "fit" column is specifically for five small Vite/Three.js demos in one monorepo, not for a production SaaS.

| Option | Free tier, key limits | Static build | Custom domain | Source visibility | Monorepo | Ease | Fit for five demos |
|---|---|---|---|---|---|---|---|
| **GitHub + GitHub Pages** | Public repos; site ≤1 GB; 100 GB/month soft bandwidth; 10 builds/hour soft (Actions builds exempt); 10-minute deploy timeout | Yes, via GitHub Actions | Yes, free HTTPS | Public repo on GitHub Free; private repo publishing needs Pro, and the site is still public | One Pages site per repo; build all demos into one artifact | Medium | **Good fallback** |
| **Cloudflare Pages** | Unlimited sites, requests, and bandwidth; 500 builds/month; 1 concurrent build; 20-minute timeout; 20,000 files; 25 MiB/file; 100 domains/project; 5 Pages projects per repo | Yes, Vite preset and Node build | Yes; subdomain CNAME, apex needs Cloudflare DNS | Public or private Git repos on Free; deployed site is public | Root directory and build command per project; watch paths; max 5 projects per repo | Easy | **Best** |
| **Netlify** | 300 credits/month hard cap; 15 credits per production deploy; 20 credits/GB bandwidth; 2 credits per 10k requests; 1 concurrent build; previews free; sites pause when credits hit zero | Yes | Yes, free SSL | Free/Personal cannot connect private GitHub org repos; site public by default | Base directory per site; five sites share one credit pool | Easy | **Poor** |
| **Vercel Hobby** | 100 GB Fast Data Transfer; 1M CDN requests; 100 deployments/day; 200 projects; 25 projects per Git repo; 45-minute build; 100 MB CLI upload | Yes | Yes, free | Public repos work; private org repos and collaboration may need Pro; site public by default | Root directory per project | Easy | **Good if personal/non-commercial** |
| **StackBlitz** | Unlimited public projects and public GitHub repos; private projects/repos paid; browser IDE | Dev server and preview only | No | Public projects on Free | URL can target a repo subdirectory; self-contained demos work best | Very easy | **Editable demos only** |
| **CodeSandbox** | 400 credits/month; unlimited public sandboxes and repos; 500 MB static hosting/user; 30 MB uploads; preview URLs | Dev server and preview; deploy elsewhere for production | No free custom-domain hosting | Public sandboxes/repos on Free | Import the repo; a per-demo folder or branch is the practical route | Very easy | **Editable demos only** |
| **Codeberg Pages** | Free for public FLOSS repos; no published bandwidth quota; custom domain supported; shared nonprofit infrastructure | No built-in build; use Forgejo Actions or commit `dist` | Yes, CNAME/ALIAS/A plus git-pages authorization | Public repo under an OSI/FSF-approved license; private only for FLOSS-related or small personal content; no private commercial hosting | One `pages` repo per user/org; repo pages; subfolders | Medium | **Fair if the code is open source** |
| **Surge** | Unlimited projects and domains; 450 MB and 10,100 files per project; no bandwidth billing; publish rate limits | No; deploy a prebuilt `dist` via CLI | Yes, free SSL | Not a source host; site public; no password protection on Free | Deploy each `dist` separately | Easy CLI, manual | **Fair for quick manual deploys** |
| **Replit** | Starter is closed to new builders as of November 2026; new users get a 3-day Core trial; Core is paid; static transfer $0.05/GB; existing Starter users get 1 published app that expires after 30 days | Yes, static deployment | Yes, on deployments | Public by default on free; paid plans add private work | One Repl per app; import a repo; not monorepo-friendly | Easy, but paywalled | **No** |
| **Glitch** | None: project hosting and profiles shut down 8 July 2025; glitch.com now redirects to the Glitch blog | N/A | N/A | N/A | N/A | N/A | **No** |
| **Firebase Hosting** | Spark: 10 GB storage; ~10 GB/month transfer (pricing page still says 360 MB/day); 2 GB max individual file; multiple sites per project; custom domain and SSL | No remote build; build locally or in CI, deploy `dist` with the CLI | Yes, free SSL | Not a source host; site public | Multiple Hosting sites/targets in one project; quota is shared | Medium | **Fair; 10 GB/month is tight for 3D** |
| **Bolt.new** | 1M tokens/month; 300K daily limit (about 3 prompts); up to 3 collaborators; `.bolt.host` hosting; no custom domain; limited hosting capacity | AI build and publish; can import a GitHub repo, but not push-to-deploy | Pro only ($25/month) | Public or private Bolt projects; GitHub import; site public | One Bolt project per import; not monorepo-aware | Easy for prompting, wrong tool here | **No** |

## 3. "bolt.dev" vs "bolt.new"

### What bolt.dev actually is

On 3 December 2026, `https://bolt.dev` served the same Bolt marketing homepage as `https://bolt.new` and declared `<link rel="canonical" href="https://bolt.new">`. It is an alternate domain for the same product, not a separate hosting service. There is no independent "bolt.dev" static host.

### What Bolt.new does

Bolt.new is an **AI app builder from StackBlitz**. You describe a website or app, and Bolt's agent writes and runs a full-stack JavaScript project in the browser using StackBlitz WebContainers. It previews the app and can publish it to Bolt Cloud. It is designed for prompt-to-app work, not for connecting an existing repository and deploying it on every push.

Bolt can import an existing GitHub repository into a Bolt project, if you have push permission on that repo. Once imported, the project is a Bolt project: the AI agent can read and edit it, and usage is metered in tokens. That is a different workflow from "GitHub is the source of truth; Cloudflare Pages builds and deploys it."

### Bolt's free plan and hosting limits

- 1M tokens per month, with a 300K daily token limit, which Bolt describes as roughly 3 prompts per day.
- Public and private projects, up to 3 collaborators.
- Website hosting at a free `*.bolt.host` address is included.
- Custom domains are **not** included on Free; they require Pro at $25/month.
- The free plan has "limited hosting capacity." If you hit the hosting limit, the site stops displaying publicly until the next billing cycle.
- Free sites show a "Made in Bolt" badge.

### Verdict

Bolt is not a good fit for five existing Vite/Three.js demos. You already have the source and the build; Bolt would add token limits, a non-Git deployment model, no free custom domain, limited hosting, and an AI agent in the edit loop. Use it only if you want AI help prototyping a new demo, then move the result into GitHub and deploy it with Cloudflare Pages or GitHub Pages.

## 4. Recommended setup for the five demos

### 4.1 Repository shape

Keep each demo self-contained: its own `package.json`, lockfile, Vite config, and `dist`. This makes Cloudflare builds predictable, makes GitHub Pages a single artifact, and lets StackBlitz open one demo folder without understanding a workspace graph.

```text
vespervale-demos/
├─ demos/
│  ├─ 01-aurora/
│  │  ├─ index.html
│  │  ├─ package.json
│  │  ├─ package-lock.json
│  │  ├─ vite.config.ts
│  │  └─ src/
│  ├─ 02-orbit/
│  ├─ 03-tide/
│  ├─ 04-prism/
│  └─ 05-drift/
├─ landing/
│  └─ index.html
├─ scripts/
│  └─ build-all.mjs
├─ .github/
│  └─ workflows/
│     └─ pages.yml
├─ package.json
└─ README.md
```

Use an MIT license (or another OSI-approved license) if you might also mirror to Codeberg. A public GitHub repo does not require a license, but a license makes reuse and mirroring unambiguous.

### 4.2 Build once, deploy anywhere

The root `package.json` only orchestrates the build:

```json
{
  "name": "vespervale-demos",
  "private": true,
  "scripts": {
    "build": "node scripts/build-all.mjs"
  }
}
```

`scripts/build-all.mjs` builds each demo and assembles a single static tree:

```js
import { execSync } from "node:child_process";
import { cpSync, mkdirSync, rmSync } from "node:fs";
import { resolve } from "node:path";

const demos = ["01-aurora", "02-orbit", "03-tide", "04-prism", "05-drift"];
const out = resolve("dist");

rmSync(out, { recursive: true, force: true });
mkdirSync(resolve(out, "demos"), { recursive: true });

for (const demo of demos) {
  const dir = resolve("demos", demo);
  execSync("npm ci && npm run build", { cwd: dir, stdio: "inherit" });

  cpSync(resolve(dir, "dist"), resolve(out, "demos", demo), {
    recursive: true,
  });
}

cpSync(resolve("landing/index.html"), resolve(out, "index.html"));
```

If the landing page has its own CSS, images, or fonts, copy the whole `landing/` directory (or make it a sixth Vite app) instead of copying only `index.html`.

The result is:

```text
dist/
├─ index.html
└─ demos/
   ├─ 01-aurora/
   ├─ 02-orbit/
   ├─ 03-tide/
   ├─ 04-prism/
   └─ 05-drift/
```

Five `npm ci` runs add build time. For five small Three.js demos this is normally a few minutes, well under Cloudflare's 20-minute limit. If cold builds become slow, switch to a root npm workspace so dependencies install once, but do that only when it is actually needed; the self-contained layout is easier to reason about and easier to open in StackBlitz.

#### Vite base paths

Each demo must know where it is mounted. A shared pattern in every `vite.config.ts`:

```ts
import { defineConfig } from "vite";

const siteBase = (process.env.SITE_BASE ?? "").replace(/\/$/, "");

export default defineConfig({
  base: `${siteBase}/demos/01-aurora/`,
});
```

- Cloudflare Pages: leave `SITE_BASE` unset, so the base is `/demos/01-aurora/`.
- GitHub Pages project site: set `SITE_BASE` to `/vespervale-demos` (or use the `base_path` output from `actions/configure-pages`), so the base becomes `/vespervale-demos/demos/01-aurora/`.
- GitHub Pages with a custom domain: set `SITE_BASE` to an empty string, so the base is `/demos/01-aurora/`.

For Three.js assets, never hard-code a root-absolute path such as `/models/scene.glb`. Use Vite's base:

```js
const modelUrl = `${import.meta.env.BASE_URL}models/scene.glb`;
```

or import assets from `src/assets` so Vite fingerprints them. This one detail prevents most "works locally, 404s on Pages" failures.

The landing page needs the same treatment: link to demos with relative paths such as `./demos/01-aurora/`, or prefix the links with `SITE_BASE`. Do not hard-code `/demos/...` if the same page also has to work at a GitHub project-site path.

### 4.3 Cloudflare Pages, primary host

1. Push the monorepo to GitHub as a public repository.
2. In the Cloudflare dashboard, go to **Workers & Pages → Create application → Pages → Connect to Git**.
3. Authorize Cloudflare's GitHub app and select the repo. This is an OAuth connection; no deploy token or repository secret is created.
4. Set the project name, production branch `main`, framework preset **Vite**, build command `npm run build`, build output directory `dist`, and root directory `/`.
5. Add `NODE_VERSION=22` as a plain environment variable, or commit a `.nvmrc` containing `22`. Do not add secrets; these demos are static. Remember that Vite environment variables are compiled into the browser bundle, so an API key in `VITE_*` is public. A demo that needs a private key needs a server-side proxy, which is outside a static free host.
6. Deploy. The build runs all five demos and assembles the single `dist/` tree.
7. Add a custom domain, for example `demos.example.com`, under **Custom domains**. If the domain is on Cloudflare DNS, Cloudflare creates the record. If DNS is elsewhere, add a CNAME from `demos` to `<project>.pages.dev`. An apex domain such as `example.com` must be a zone on Cloudflare.
8. Push to `main` to deploy production. Open a pull request to get a preview URL.

Cloudflare's monorepo limit is five Pages projects per repository. The single-project layout above avoids that ceiling; if you later split into one project per demo, you will have exactly five and no room for a separate landing-page project.

Path-based URLs are the simplest. If you want per-demo subdomains such as `aurora.example.com`, set that demo's Vite base to `/` and create one Pages project per demo. That consumes all five project slots, so the landing page has to live in one of those projects or on GitHub Pages.

No API token, no `wrangler` secret, no `.env` file. If you later add a Pages Function, that is a different product with its own Workers free limits; the static demos do not need it.

### 4.4 GitHub Pages, fallback host

Set **Settings → Pages → Build and deployment → Source** to **GitHub Actions**, then add `.github/workflows/pages.yml`:

```yaml
name: Deploy demos to GitHub Pages

on:
  push:
    branches: [main]
  workflow_dispatch:

permissions:
  contents: read
  pages: write
  id-token: write

concurrency:
  group: pages
  cancel-in-progress: true

jobs:
  build:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4

      - uses: actions/setup-node@v4
        with:
          node-version: 22

      - name: Setup Pages
        id: pages
        uses: actions/configure-pages@v5

      - name: Build all demos
        run: npm run build
        env:
          SITE_BASE: ${{ steps.pages.outputs.base_path }}

      - name: Upload artifact
        uses: actions/upload-pages-artifact@v4
        with:
          path: dist

  deploy:
    needs: build
    runs-on: ubuntu-latest
    environment:
      name: github-pages
      url: ${{ steps.deployment.outputs.page_url }}
    steps:
      - name: Deploy to GitHub Pages
        id: deployment
        uses: actions/deploy-pages@v4
```

This uses the automatic `GITHUB_TOKEN`; there is no PAT and no repository secret. GitHub Actions minutes are free for public repositories.

Notes:

- Without a custom domain, the site is at `https://<user>.github.io/vespervale-demos/`, and `SITE_BASE` from `configure-pages` supplies the repo path.
- With a custom domain, add a `CNAME` file at the root of `dist` (for example `demos.example.com`) and configure the same domain in **Settings → Pages**. For a subdomain, point a CNAME at `<user>.github.io`; for an apex, use GitHub's A/AAAA records. Enable **Enforce HTTPS**.
- Use a different hostname for the fallback, such as `gh.example.com`, so it does not compete with the Cloudflare hostname.

### 4.5 Editable demos with StackBlitz and CodeSandbox

Add an "Open in StackBlitz" badge to each demo's README and to the landing page:

```md
[![Open in StackBlitz](https://developer.stackblitz.com/img/open_in_stackblitz.svg)](https://stackblitz.com/fork/github/ORG/REPO/tree/main/demos/01-aurora)
```

StackBlitz supports a path inside a public GitHub repo, so `/tree/main/demos/01-aurora` opens that folder. The `/fork/` prefix gives the visitor their own copy instead of a read-only import.

Free-plan caveats:

- StackBlitz's free Personal plan covers unlimited **public** projects and public GitHub repos. Private projects and private repo editing are paid.
- Editing in StackBlitz does not push to your GitHub repo automatically. The visitor gets a fork; saving back requires connecting GitHub and having write access.
- CodeSandbox is the alternate: free workspaces get 400 credits/month and unlimited public sandboxes/repos. Its free static hosting is 500 MB per user with 30 MB uploads, and custom-domain hosting is not a free feature. Use it for editing and previews, not as the production host.

### 4.6 Domain and DNS layout

| Host | Example hostname | DNS |
|---|---|---|
| Cloudflare Pages (primary) | `demos.example.com` | CNAME to `<project>.pages.dev`; apex requires Cloudflare DNS |
| GitHub Pages (fallback) | `gh.example.com` | CNAME to `<user>.github.io`; apex uses GitHub A/AAAA records |
| StackBlitz / CodeSandbox | their own preview URLs | none |

Keep one host per hostname. Do not point `demos.example.com` at both providers; DNS has one answer, and certificate issuance will be confusing while you switch.

### 4.7 Deployment checklist

- [ ] Public GitHub repo with an explicit license.
- [ ] Each demo builds from its own folder with `npm ci && npm run build`.
- [ ] No root-absolute asset paths; all Three.js assets use `import.meta.env.BASE_URL` or Vite imports.
- [ ] Large GLB/HDRI files compressed (Draco/Meshopt, KTX2) and under 25 MiB each.
- [ ] Cloudflare Pages project builds `npm run build` to `dist`, root `/`.
- [ ] GitHub Actions workflow deploys the same `dist`.
- [ ] Custom domain and HTTPS enabled on the primary host.
- [ ] StackBlitz links point at the correct demo subfolder.
- [ ] No secrets, tokens, or `.env` files in the repo or build settings.

## 4a. Interactive comparison page

The local preview is at http://127.0.0.1:4183/ and the deployable bundle is at http://127.0.0.1:4184/. The source is `content-staging/vespervale-compare/index.html`, and the ready-to-upload folder is `content-staging/vespervale-compare/site/` or `vespervale-comparison-site.zip`. It shows one live iframe at a time, with buttons for Kimi, Sonnet, DeepSeek, SubQ and Haiku, plus the score, time and list-price table. Loading five WebGL contexts at once will fight for the GPU, so one iframe plus a switcher is the right shape.

For a public version, build each demo with a relative base and copy the dist folders into one static site:

```text
site/
  index.html          (the comparison page)
  demos/kimi/
  demos/sonnet/
  demos/deepseek/
  demos/subq/
  demos/haiku/
```

Replace the localhost URLs in the switcher with `./demos/<slug>/` and deploy the `site/` folder to Cloudflare Pages or GitHub Pages. Add an "Open full tab" link for each demo. StackBlitz can import the GitHub repo for readers who want to edit, and you can link each demo folder.

This gives users one page to compare the five builds, with orbit, day/night, tree click and photo mode all live.

## 5. Free-tier caveats and what would trigger costs

### 5.1 Costs by provider

| Provider | Free | What triggers a charge |
|---|---|---|
| **Domain registrar** | None | Registering/renewing a domain; typically the only unavoidable cost if you want a custom name |
| **Cloudflare Pages** | Static hosting, unlimited bandwidth/requests, 500 builds/month | Workers/Pages Functions beyond the Workers free allowance; R2 storage/operations beyond free; more than 100 custom domains; a paid Cloudflare plan for advanced features |
| **GitHub Pages** | Public repos, 1 GB site, 100 GB/month soft bandwidth | GitHub Pro if you need Pages from a private repo; private-repo Actions minutes beyond the free allowance; GitHub may ask you to reduce usage above the soft limits |
| **Netlify** | 300 credits/month, hard cap | At 15 credits per production deploy and 20 credits/GB, 300 credits is about 20 deploys or about 15 GB of bandwidth. When it hits zero, all sites pause. Personal is $9/month for 1,000 credits; Pro starts at $20/month |
| **Vercel Hobby** | 100 GB transfer, 1M requests, 100 deploys/day | Commercial use requires Pro ($20/month). Above Hobby limits, you generally wait for the 30-day window or upgrade; Hobby is not a pay-as-you-go plan |
| **Firebase Hosting** | 10 GB storage, 10 GB/month transfer | Moving to Blaze for more storage/transfer; old releases count toward storage, so prune them. Firebase's pricing page still lists 360 MB/day, which it describes as ~10 GB/month; the Hosting quotas doc lists 10 GB/month. Budget for about 10 GB/month either way |
| **Surge** | Unlimited projects/domains, 450 MB and 10,100 files per project | Pro at $30/month for password protection and redirects/rewrites; there is no bandwidth metering |
| **Replit** | 3-day Core trial for new users; Starter is closed | Core subscription; static data transfer at $0.05/GB; custom domains and always-on deployments |
| **CodeSandbox** | 400 credits/month, public sandboxes | Pro/paid credits for more VM time, private work, and larger uploads |
| **StackBlitz** | Unlimited public projects | Personal+ or Teams for private projects/repos |
| **Bolt.new** | 1M tokens/month, `.bolt.host` hosting | Pro at $25/month for custom domains, more tokens, and more hosting capacity; sites stop at the hosting limit |
| **Codeberg** | Free for public FLOSS repos | No paid tier; donate to the nonprofit. Private commercial hosting is not offered; self-host Forgejo if you need that |

Netlify deserves a specific warning for a five-project monorepo: if you connect the repo as five separate Netlify sites, one push that deploys all five can consume 75 credits (5 × 15), leaving roughly four full-fleet deploys per month out of the 300-credit allowance. Even as a single site, 15 credits per production deploy is a poor fit for frequent demo updates.

### 5.2 Three.js-specific traps

- **Bandwidth is the real constraint, not storage.** A 10 MB scene viewed 10,000 times is 100 GB. Cloudflare Pages has no static bandwidth cap, so it is the safest free host for heavy 3D. GitHub Pages has a 100 GB/month soft cap; Firebase has 10 GB/month; Netlify's 300 credits buy roughly 15 GB at 20 credits/GB.
- **Cloudflare's 25 MiB per-file limit.** A single uncompressed HDRI or GLB can exceed it. Compress textures, use KTX2, Draco or Meshopt, and split large assets. If a file genuinely must be larger, put it in Cloudflare R2 (which has its own free allowance) rather than fighting the Pages limit.
- **GitHub Pages' 1 GB site limit is for the whole published site,** so all five demos plus assets must fit. Keep each demo's `dist` lean; do not commit source maps or raw source assets that are not served.
- **Cloudflare's 20,000-file limit** can be hit by texture sequences or frame-by-frame assets. Prefer spritesheets, atlases, or compressed texture arrays.
- **Build time.** Cloudflare Free runs one build at a time with a 20-minute timeout. Five separate `npm ci` runs are fine for small demos; if a build approaches the limit, move to a workspace with one install or split into per-demo Pages projects.
- **Caching.** Cloudflare lets you set headers with a `_headers` file; use long-lived immutable caching for hashed assets in `/assets/`. GitHub Pages gives you much less control, which is another reason it is the fallback.
- **Preview URLs are not a CDN guarantee.** Cloudflare keeps 100 recent deployments and deletes previews older than 30 days. Do not treat a preview URL as a permanent link.

### 5.3 Terms-of-service caveats

- **GitHub Pages** is not intended as a free host for an online business, e-commerce, or SaaS. For a portfolio or open-source demos it is fine. If Vespervale sells something, use Cloudflare Pages as the public host.
- **Vercel Hobby** is restricted to personal, non-commercial use. If a client paid you to build the demos, or the demos promote a business, Hobby is the wrong plan.
- **Netlify Free/Personal** cannot connect private GitHub organization repositories. Public repos are fine; private org repos need Pro.
- **Codeberg** only allows public content under an OSI/FSF-approved license, and private repos only for FLOSS-related or small personal use. Do not use it for proprietary client work. Codeberg says there is no quota for valid use, but reviews projects above roughly 750 MiB of Git storage or 1.5 GiB of packages/LFS/attachments.
- **Bolt Free** is token-metered and hosting-metered. It is not a "set and forget" host.

## 6. Sources

All URLs accessed **3 December 2026**.

### GitHub and GitHub Pages

- GitHub Pages limits: https://docs.github.com/en/pages/getting-started-with-github-pages/github-pages-limits
- Configuring a publishing source: https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site
- Custom workflows for GitHub Pages: https://docs.github.com/en/pages/getting-started-with-github-pages/using-custom-workflows-with-github-pages
- Custom domains and GitHub Pages: https://docs.github.com/en/pages/configuring-a-custom-domain-for-your-github-pages-site/about-custom-domains-and-github-pages
- Securing GitHub Pages with HTTPS: https://docs.github.com/en/pages/getting-started-with-github-pages/securing-your-github-pages-site-with-https
- GitHub Actions billing and usage (public repos free): https://docs.github.com/en/actions/concepts/billing-and-usage

### Cloudflare Pages

- Cloudflare Pages limits: https://developers.cloudflare.com/pages/platform/limits/
- Cloudflare Pages product page ("unlimited sites, seats, requests, and bandwidth"): https://pages.cloudflare.com/
- Cloudflare Pages monorepos (5 projects per repo): https://developers.cloudflare.com/pages/configuration/monorepos/
- Cloudflare Pages Git integration (private and public repos): https://developers.cloudflare.com/pages/get-started/git-integration/
- Cloudflare Pages custom domains: https://developers.cloudflare.com/pages/configuration/custom-domains/
- Cloudflare Pages framework guides: https://developers.cloudflare.com/pages/framework-guides/

### Netlify

- Netlify pricing: https://www.netlify.com/pricing/
- Netlify credit-based pricing plans: https://docs.netlify.com/manage/accounts-and-billing/billing/billing-for-credit-based-plans/credit-based-pricing-plans/
- Netlify credit usage (15 credits/deploy, 20 credits/GB, 2 credits/10k requests): https://docs.netlify.com/manage/accounts-and-billing/billing/billing-for-credit-based-plans/how-credits-work/
- Netlify Pro and private org repositories: https://www.netlify.com/guides/netlify-pro-no-more-workarounds/

### Vercel

- Vercel Hobby plan: https://vercel.com/docs/plans/hobby
- Vercel limits (100 GB transfer, 1M requests, 100 deploys/day, 25 projects/repo): https://vercel.com/docs/limits
- Vercel monorepos: https://vercel.com/docs/monorepos
- Vercel Terms of Service, section 4 (Hobby is personal/non-commercial): https://vercel.com/legal/terms

### Firebase Hosting

- Firebase Hosting usage quotas and pricing (10 GB storage, 10 GB/month transfer, 2 GB max file): https://firebase.google.com/docs/hosting/usage-quotas-pricing
- Firebase Hosting custom domains: https://firebase.google.com/docs/hosting/custom-domain
- Firebase Hosting multiple sites: https://firebase.google.com/docs/hosting/multisites

### Codeberg Pages

- Codeberg Pages documentation: https://docs.codeberg.org/codeberg-pages/
- Codeberg Pages custom domains: https://docs.codeberg.org/codeberg-pages/using-custom-domain/
- Codeberg Terms of Use (FLOSS license requirement): https://codeberg.org/Codeberg/org/src/branch/main/TermsOfUse.md
- Codeberg FAQ (private repos, licensing): https://docs.codeberg.org/getting-started/faq/

### Surge

- Surge pricing (free projects/domains, 450 MB and 10,100 files per project): https://surge.sh/pricing
- Surge custom domains: https://surge.sh/docs/platform/custom-domains

### Replit

- Replit pricing and plans (Starter closed to new builders, 3-day Core trial): https://docs.replit.com/help/pricing-and-plans
- Replit publishing costs (static hosting free, $0.05/GB transfer): https://docs.replit.com/billing/deployment-pricing
- Replit Starter plan (1 published app, expires after 30 days): https://docs.replit.com/billing/plans/starter-plan

### Glitch

- Glitch shutdown announcement (hosting ends 8 July 2025): https://blog.glitch.com/post/changes-are-coming-to-glitch/
- Glitch farewell post: https://blog.glitch.com/post/goodbye-glitch

### StackBlitz

- StackBlitz pricing: https://stackblitz.com/pricing
- StackBlitz general FAQ (free Personal plan, public projects): https://developer.stackblitz.com/guides/user-guide/general-faqs
- Launching projects from GitHub (URL path and `/fork/`): https://developer.stackblitz.com/guides/integration/open-from-github

### CodeSandbox

- CodeSandbox subscriptions (400 free credits/month): https://codesandbox.io/docs/learn/plans/subscriptions
- CodeSandbox pricing (500 MB static hosting/user, 30 MB upload): https://codesandbox.io/pricing
- CodeSandbox plan overview (unlimited public sandboxes/repos): https://codesandbox.io/docs/learn/plans/plan-overview
- CodeSandbox deployment docs: https://codesandbox.io/docs/deployment

### Bolt

- Bolt.dev (serves the Bolt homepage; canonical is bolt.new): https://bolt.dev
- Bolt.new pricing (1M tokens/month, 300K daily, 3 collaborators, no custom domains on Free): https://bolt.new/pricing
- Bolt hosting (free `.bolt.host`, custom domains Pro, hosting limits): https://support.bolt.new/bolt-cloud/hosting
- Bolt GitHub integration (importing an existing repository): https://support.bolt.new/integrations/git
- Bolt intro (AI app builder from StackBlitz): https://support.bolt.new/get-started/intro-bolt
