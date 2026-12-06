<p align="center">
  <a href="https://hyzecloud.com/pt-br/sdk-typescript?utm_source=npm&utm_medium=readme&utm_campaign=sdk-ts"><img src="https://raw.githubusercontent.com/Hyze-Cloud/.github/main/profile/hyze-banner.gif" alt="Hyze Cloud" width="100%"></a>
</p>

# @hyze-cloud/sdk

[![CI](https://github.com/Hyze-Cloud/hyzecloud-sdk-ts/actions/workflows/ci.yml/badge.svg)](https://github.com/Hyze-Cloud/hyzecloud-sdk-ts/actions/workflows/ci.yml)
[![npm](https://img.shields.io/npm/v/@hyze-cloud/sdk)](https://www.npmjs.com/package/@hyze-cloud/sdk)
[![node](https://img.shields.io/node/v/@hyze-cloud/sdk)](https://www.npmjs.com/package/@hyze-cloud/sdk)
[![license](https://img.shields.io/badge/license-MIT-blue)](./LICENSE)

Official **Node.js / Bun** SDK for the [Hyze Cloud API](https://docs.hyzecloud.app).

> **[Hyze Cloud](https://hyzecloud.com/pt-br?utm_source=npm&utm_medium=readme&utm_campaign=sdk-ts)** is Brazilian hosting for sites, APIs and bots: push your code from GitHub or a ZIP, and it builds and goes live with HTTPS, with the database in the same dashboard. Billed in BRL (Pix or card), with support in Portuguese. Plans from R$ 5,99/month, with a 7-day free trial.

- Zero runtime dependencies (uses native `fetch`)
- Works on **Node 18+** and **Bun**
- Typed helpers for apps, databases, API keys, invoices, GitHub, plans
- Consistent `HyzeError` with status / code / `Retry-After`

## Install

```bash
npm install @hyze-cloud/sdk
# or
bun add @hyze-cloud/sdk
```

## Quickstart

```ts
import { HyzeCloud, HyzeError } from "@hyze-cloud/sdk";

const hyze = new HyzeCloud({
  apiKey: process.env.HYZE_API_KEY, // hyze_...
  // baseUrl: "https://api.hyzecloud.com/api", // default
  // workspaceId: "org_...", // optional
});

const { apps } = await hyze.apps.list();
console.log(apps.map((a) => `${a.name} (${a.status})`));

try {
  await hyze.apps.restart("app_001");
} catch (err) {
  if (err instanceof HyzeError) {
    console.error(err.status, err.code, err.message);
    if (err.isRateLimited) console.error("retry after", err.retryAfterSeconds);
  }
  throw err;
}
```

## Apps

```ts
// List / get (typed public shapes)
const list = await hyze.apps.list();
// list.apps[0]: id, name, workspaceId, runtime, status, ramMB, domain, ...

const detail = await hyze.apps.get("app_001");
// detail.container: id (app id), publicUrl, stats, sourceRepo*, no Docker image

// Lifecycle
await hyze.apps.start("app_001");
await hyze.apps.stop("app_001");
await hyze.apps.restart("app_001");

// Logs & env
await hyze.apps.logs("app_001", { tail: 200, timestamps: true });
await hyze.apps.getEnv("app_001");
await hyze.apps.setEnv("app_001", { NODE_ENV: "production" });

// Deploy history (paginated)
await hyze.apps.deployments("app_001", { limit: 30 });

// One deploy: details with the stage timeline, build log, live progress
await hyze.apps.deployment("app_001", "dep_001");
await hyze.apps.deploymentLogs("app_001", "dep_001");
await hyze.apps.buildProgress("app_001"); // latest build, or pass a deploymentId

// Act on a deploy
await hyze.apps.cancelDeployment("app_001", "dep_001");
await hyze.apps.retryDeployment("app_001", "dep_001"); // same source, after a failure
await hyze.apps.rollbackDeployment("app_001", "dep_001"); // back to an older deploy
await hyze.apps.rebuild("app_001"); // rebuild with the current files

// Runtime stats for several apps at once
await hyze.apps.stats(["app_001", "app_002"]);

// Custom domains: add, point the CNAME at `cnameTarget`, then verify
const { domain } = await hyze.apps.addDomain("app_001", "api.example.com");
// domain.cnameTarget, domain.status, domain.sslStatus
await hyze.apps.verifyDomain("app_001", domain.id);
await hyze.apps.listDomains("app_001");
await hyze.apps.removeDomain("app_001", domain.id);

// Deploy from ZIP (Node / Bun)
import { readFileSync } from "node:fs";

await hyze.apps.deployFromZip({
  file: readFileSync("./app.zip"),
  name: "my-api",
  runtime: "node",
  memoryMB: 512,
  // startupCommand optional — omit or "auto" to let Hyze detect
  exposePort: 3000,
  subdomain: "my-api",
});

// Custom start when you need full control:
// await hyze.apps.deployFromZip({ ..., startupCommand: "node server.js" });

// Deploy from GitHub (startupCommand optional — defaults to auto)
await hyze.apps.deployFromRepo({
  name: "my-api",
  runtime: "bun",
  memoryMB: 512,
  repository: {
    id: 123,
    owner: "acme",
    name: "api",
    branch: "main",
  },
});
```

## Databases

```ts
await hyze.databases.create({
  name: "prod-postgres",
  engine: "postgresql",
  memoryMB: 1024,
  storageGB: 20,
});

await hyze.databases.list();
await hyze.databases.start("db_001");
await hyze.databases.createBackup("db_001");
await hyze.databases.statsMany(["db_001", "db_002"]); // runtime stats, one call
```

## Tags

Labels to group apps and databases. A tag is a filter: it gives no access and has no quota.

```ts
const { tag } = await hyze.tags.create({ name: "production", color: "#7c46ce" });
await hyze.tags.setLinks({ kind: "app", id: "app_001", tagIds: [tag.id] }); // final list, not an add
await hyze.tags.list();
await hyze.tags.update(tag.id, { name: "prod" });
await hyze.tags.delete(tag.id);
```

## API keys, invoices, GitHub, plans

```ts
const { keys } = await hyze.apiKeys.list();
const created = await hyze.apiKeys.create({ name: "ci" });
// created.key.key is the one-time secret

const { invoices } = await hyze.invoices.list();
// list items: no PIX / provider internals
const pix = await hyze.invoices.createPix({ planId: "pro", interval: "month" });
// pix.invoice.brCode / brCodeBase64 for checkout

await hyze.github.status();
await hyze.github.repos();

const current = await hyze.plans.current();
// current.plan + current.usage (no nested apps/databases arrays)
```

## Low-level access

```ts
// Any path under the API base
await hyze.get("/apps/");
await hyze.post("/apps/app_001/restart");
await hyze.request("/apps/", { method: "GET", query: { workspaceId: "org_1" } });
```

## Environment

| Variable | Description |
| --- | --- |
| `HYZE_API_KEY` | Default API key if `apiKey` is omitted |
| `HYZE_API_URL` | Override base URL (default `https://api.hyzecloud.com/api`) |
| `HYZE_WORKSPACE_ID` | Optional workspace scope for smoke / client |

## Live smoke test (API real)

Exercises list/get **and** write flows: create database → status/stats/backup, deploy ZIP app → env/logs/lifecycle/backup, then deletes what it created (unless you keep resources). Prints full JSON body per step (secrets redacted).

```bash
# PowerShell
$env:HYZE_API_KEY="hyze_sua_chave"
bun run smoke

# bash
HYZE_API_KEY=hyze_sua_chave bun run smoke

# local API
HYZE_API_KEY=hyze_xxx HYZE_API_URL=http://127.0.0.1:3001/api bun run smoke

# compact (one line only)
HYZE_SMOKE_COMPACT=1 bun run smoke

# larger body dump (default 4000 chars)
HYZE_SMOKE_MAX_CHARS=12000 bun run smoke

# only lists/gets (no create/deploy/delete)
HYZE_SMOKE_READ_ONLY=1 bun run smoke

# create resources but do not delete them
HYZE_SMOKE_KEEP=1 bun run smoke

# database engine (default redis) and RAM for smoke resources
HYZE_SMOKE_ENGINE=postgresql HYZE_SMOKE_MEMORY_MB=256 bun run smoke

# public app host suffix (API requires FQDN, e.g. smoke-xxx.hyzecloud.app)
HYZE_SMOKE_BASE_DOMAIN=hyzecloud.app bun run smoke
```

Script: `scripts/live-smoke.ts`

## Development

```bash
bun install
bun run typecheck
bun run test          # every method: which HTTP call it makes
bun run build
bun run check:api     # are the routes this SDK calls still there?
```

`check:api` hits the production API **unauthenticated**: a 404 means the route is gone, any other
status (401/400/…) means it exists. It runs on every PR, on the daily schedule and before publishing
— a published client calling a dead route is a 404 for the user.

## Release

The tag drives the version: `vX.Y.Z` must match `package.json`, otherwise the workflow aborts before
publishing.

```bash
npm version patch   # or minor / major
git push --follow-tags
```

`release.yml` runs typecheck + build + `check:api` and publishes with `--access public`, signing
provenance from the workflow itself.

Authentication is **Trusted Publishing (OIDC)**, not a token: the npm package is bound to this
repository and to `release.yml`, so a publish is only accepted coming from here. The binding is a
one-time owner command (it needs interactive 2FA):

```bash
npm trust github @hyze-cloud/sdk --file release.yml --repo Hyze-Cloud/hyzecloud-sdk-ts --allow-publish
```

There is no `NPM_TOKEN` anywhere — npm is restricting tokens that bypass 2FA for direct publishing.

## Guides

Step-by-step guides that end with the project online (Node.js and Bun):

- [Host a Node.js API 24/7](https://hyzecloud.com/en-us/guias/como-hospedar-uma-api-node?utm_source=npm&utm_medium=readme&utm_campaign=guides)
- [Host a Discord bot (discord.js) 24/7](https://hyzecloud.com/en-us/guias/como-hospedar-bot-discord?utm_source=npm&utm_medium=readme&utm_campaign=guides)
- [Discord bot with PostgreSQL: XP, /rank and /top](https://hyzecloud.com/en-us/guias/bot-discord-com-banco-de-dados?utm_source=npm&utm_medium=readme&utm_campaign=guides)
- [Host a WhatsApp bot 24/7](https://hyzecloud.com/en-us/guias/como-hospedar-bot-whatsapp?utm_source=npm&utm_medium=readme&utm_campaign=guides)
- [Node.js hosting in Brazil: what to look for](https://hyzecloud.com/en-us/guias/hospedagem-node-js-brasil?utm_source=npm&utm_medium=readme&utm_campaign=guides)

Open-source projects:

- [Discord ticket bot](https://github.com/Hyze-Cloud/bot-ticket-discord) · open-source starter you can deploy as is
- [WhatsApp sticker bot](https://github.com/Hyze-Cloud/bot-figurinha-whatsapp) · open-source starter you can deploy as is

## Docs

- [Hyze Cloud Docs](https://docs.hyzecloud.app)
- [API introduction](https://docs.hyzecloud.app/api-reference/introduction)
- [Rate limits](https://docs.hyzecloud.app/en/concepts/rate-limits)

## License

MIT
