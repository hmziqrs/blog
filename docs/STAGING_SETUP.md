# Staging setup

Staging has its own Cloudflare resources. Prerequisites, API token and GitHub variables are the same as in [Production setup](./PRODUCTION_SETUP.md).

## 1. Create the resources

```bash
bunx cf d1 create --name blog-db-staging
bunx cf kv namespaces create --title RATE_LIMIT_KV_STAGING
bunx cf queues create --queue-name newsletter-send-staging
bunx cf queues create --queue-name newsletter-dlq-staging
bunx cf r2 buckets create --name blog-media-staging
```

Put the D1 and KV IDs in the staging branches of `apps/api/cloudflare.config.ts`. A new D1 ID also goes in the `db:migrate:staging` script and the `D1_DATABASE_ID` variable. A new queue needs its ID in the staging deploy job of `.github/workflows/ci.yml`.

In the dashboard, allow the r2.dev subdomain on `blog-media-staging`, create an R2 token for that bucket and enable Email Routing on the zone.

## 2. Turnstile

Staging uses Cloudflare's [test keys](https://developers.cloudflare.com/turnstile/troubleshooting/testing), which always pass:

| Key        | Value                                 |
| ---------- | ------------------------------------- |
| Site key   | `1x00000000000000000000AA`            |
| Secret key | `1x0000000000000000000000000000000AA` |

## 3. Deploy

Fill in `.env` as for production, with the staging bucket, R2 token, D1 ID and test site key. Then:

```bash
MEDIA_CONTENT_DIR=content-staging bun run deploy:staging
```

Without `MEDIA_CONTENT_DIR`, the media upload reads `content/`. The script migrates the database, uploads media, deploys the API Worker `hmziqblog-api-staging`, then builds the site from `content-staging/` and deploys it to `hmziqblog-web-staging`.

## 4. Worker secrets

```bash
bunx cf workers secrets update TURNSTILE_SECRET_KEY --worker hmziqblog-api-staging --type secret_text --text "1x0000000000000000000000000000000AA"
bunx cf workers secrets update NEWSLETTER_SEND_SECRET --worker hmziqblog-api-staging --type secret_text --text "<output of openssl rand -hex 32>"
bunx cf workers secrets update EMAIL_FROM_ADDRESS --worker hmziqblog-api-staging --type secret_text --text "no-reply@<your-domain>"
```

## 5. Verify

| Resource | URL                                               |
| -------- | ------------------------------------------------- |
| Site     | `https://blog-staging.hmziq.rs`                   |
| API      | `https://hmziqblog-api-staging.hmziq.workers.dev` |

```bash
curl -X POST https://hmziqblog-api-staging.hmziq.workers.dev/api/newsletter/subscribe \
  -H "Content-Type: application/json" \
  -d '{"email":"test@example.com","token":"test"}'
```

The site sends `X-Robots-Tag: noindex`. CI deploys staging after the checks pass on every push to `master`.
