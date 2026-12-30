# Production setup

One-time setup of the production Cloudflare resources. [Staging](./STAGING_SETUP.md) has its own set.

## Prerequisites

- A Cloudflare account with the domain added and R2 enabled
- `bun install`, then `bunx cf auth login`
- Node.js 24, from 24.22, for the `cf` CLI (CI uses Node 24)

## API token

Create a custom token under **My Profile → API Tokens** with Edit access to:

- Account: Workers Scripts, D1, Queues, Workers R2 Storage, Workers KV Storage
- Zone `hmziq.rs`: Workers Routes

## 1. Create the resources

```bash
bunx cf d1 create --name blog-db
bunx cf kv namespaces create --title RATE_LIMIT_KV
bunx cf queues create --queue-name newsletter-send
bunx cf queues create --queue-name newsletter-dlq
bunx cf r2 buckets create --name blog-media
```

Put the D1 and KV IDs in `apps/api/cloudflare.config.ts`. A new D1 ID also goes in the `db:*` scripts in the root `package.json` and in the `D1_DATABASE_ID` GitHub variable.

## 2. Dashboard

- **R2 → blog-media → Settings:** add a custom domain (or allow the r2.dev subdomain). Its public URL is `R2_PUBLIC_URL`.
- **R2 → Manage R2 API Tokens:** create an Object Read & Write token for `blog-media` only.
- **Email Routing:** enable it on the zone and accept the DNS records. The sender address must use this domain.
- **Turnstile:** add a widget for `blog.hmziq.rs` and keep the site key and secret key.

## 3. Local `.env`

Copy `.env.example` to `.env` and fill it in. Manual deploys and the newsletter scripts read it.

| Variable                    | Production value                                 |
| --------------------------- | ------------------------------------------------ |
| `CLOUDFLARE_ACCOUNT_ID`     | Your account ID                                  |
| `CLOUDFLARE_API_TOKEN`      | The API token above                              |
| `D1_DATABASE_ID`            | The `blog-db` ID                                 |
| `R2_ACCOUNT_ID`             | Same as the account ID                           |
| `R2_ACCESS_KEY_ID`          | From the R2 token                                |
| `R2_SECRET_ACCESS_KEY`      | From the R2 token                                |
| `R2_BUCKET_NAME`            | `blog-media`                                     |
| `R2_PUBLIC_URL`             | The bucket's public URL                          |
| `PUBLIC_TURNSTILE_SITE_KEY` | The widget's site key                            |
| `PUBLIC_API_BASE`           | Empty, so the site calls its own domain          |
| `PUBLIC_FIREBASE_*`         | From the Firebase console; empty means no analytics |
| `SITE_URL`                  | `https://blog.hmziq.rs`                          |
| `NEWSLETTER_SEND_SECRET`    | The same value as the Worker secret              |

The deploy scripts set `PUBLIC_SITE_URL` themselves, and the staging one turns analytics off. With `PUBLIC_ANALYTICS` unset, analytics run in every build but not in the dev server. `true` or `false` overrides that, and an empty value turns them off.

## 4. First deploy

```bash
bun run deploy:prod
```

This applies the migrations, uploads `content/` media to R2, deploys the API Worker `hmziqblog-api` with its route `blog.hmziq.rs/api/newsletter/*`, then builds and deploys the site Worker `hmziqblog-web` on `blog.hmziq.rs`.

## 5. Worker secrets

```bash
bunx cf workers secrets update TURNSTILE_SECRET_KEY --worker hmziqblog-api --type secret_text --text "<turnstile-secret-key>"
bunx cf workers secrets update NEWSLETTER_SEND_SECRET --worker hmziqblog-api --type secret_text --text "<output of openssl rand -hex 32>"
bunx cf workers secrets update EMAIL_FROM_ADDRESS --worker hmziqblog-api --type secret_text --text "no-reply@<your-domain>"
```

The API rejects signups with 503 if the Turnstile secret is missing or is a Cloudflare test key; only staging accepts test keys.

The other Worker variables (`ENVIRONMENT`, `ALLOWED_ORIGIN`, `SITE_URL`) are set in `apps/api/cloudflare.config.ts`.

## GitHub Actions

Create the `stage` and `prod` environments under **Settings → Environments**.

| Name                        | Kind     | Scope       | Value                                             |
| --------------------------- | -------- | ----------- | ------------------------------------------------- |
| `CLOUDFLARE_API_TOKEN`      | Secret   | repo        | The API token                                     |
| `CLOUDFLARE_ACCOUNT_ID`     | Variable | repo        | Your account ID                                   |
| `R2_ACCOUNT_ID`             | Variable | repo        | Same as the account ID                            |
| `R2_ACCESS_KEY_ID`          | Secret   | stage, prod | R2 token for that environment's bucket            |
| `R2_SECRET_ACCESS_KEY`      | Secret   | stage, prod | R2 token for that environment's bucket            |
| `R2_BUCKET_NAME`            | Variable | stage, prod | `blog-media-staging` or `blog-media`              |
| `R2_PUBLIC_URL`             | Variable | stage, prod | That bucket's public URL, also for issue images   |
| `D1_DATABASE_ID`            | Variable | stage, prod | That environment's D1 ID                          |
| `PUBLIC_TURNSTILE_SITE_KEY` | Variable | stage, prod | Test key on stage, widget key on prod             |
| `SITE_URL`                  | Variable | prod        | `https://blog.hmziq.rs`, used to send newsletters |
| `NEWSLETTER_SEND_SECRET`    | Secret   | prod        | The same value as the Worker secret               |
| `PUBLIC_FIREBASE_*`         | Variable | prod        | The seven values from the Firebase console        |

## What deploys when

After the checks pass on a push to `master`, CI deploys staging, then:

- the production site, if `content/` changed
- the production site and API, if `CHANGELOG.md` has a new newest version (notes under `[Unreleased]` do not count)
- new newsletter issues, by email, after the production site is live

CI compares each push with the last run on `master` that passed, so changes from a failed run deploy with the next one that passes. If it cannot find that commit, the `detect` job fails and nothing is deployed to production or emailed. Deploy and send by hand, then re-run the failed jobs so that this commit becomes the new base.

To deploy by hand through CI, run `bun run ci:staging`, `bun run ci:web-prod` or `bun run ci:api-prod` (needs `gh`).

## Newsletter

Signups are stored in D1. To send an issue, add `content/newsletters/<slug>.md` with a `title` and a `date` (optionally a `subject`, a `description`, and `posts`, a list of post slugs to link) and push it to `master`. The file name is lowercase words joined by hyphens. **CI deploys the site, then emails every subscriber.** Editing a sent issue does not send it again.

Images for an issue go in `content/newsletters/media/`. The send links them at `R2_PUBLIC_URL` and fails if one is missing or not uploaded.

`bun run newsletter:send <slug>` sends the same email from your machine, using `SITE_URL`, `NEWSLETTER_SEND_SECRET` and, for an issue with images, `R2_PUBLIC_URL`. `--force` queues a sent issue again, and subscribers who already received it are skipped.

The API queues one message per subscriber. The queue consumer (`apps/api/src/modules/newsletter/queue-consumer.ts`) sends them, and messages that keep failing go to `newsletter-dlq`. The same Worker reads that queue, logs each message and records the delivery as `failed`. `--force` tries those subscribers again.

`bun run newsletter:admin` shows subscriber counts, recent sends and failed deliveries; add `subscribers`, `sends` or `status` for more.
