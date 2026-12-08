# Development

## Prerequisites

- Node.js 20 or newer
- pnpm 9 or newer

## Install and run

```sh
pnpm install
pnpm dev
```

The mobile web client is served by Vite at `http://localhost:5173`. The Node API
is available at `http://localhost:3001`; `GET /health` returns service status.

Use `.env.example` as the starting point for environment configuration.

Theme data is maintained outside version control in `config/themes.json`.
Images referenced by the configuration are served from
`apps/client/public/themes/`; provision those images before building the client.
Both paths are gitignored, so provide them when setting up a fresh checkout and
include them in deployment. Voter responses are stored in SQLite at `SQLITE_PATH`
(default: `data/votes.sqlite`). Removing a configured theme preserves its IDs in
existing proposals but hides them from new voting; use the configuration-status
warning to identify migration impact.

## Validation

```sh
pnpm typecheck
pnpm test
pnpm build
```

The workspace uses a pnpm monorepo:

- `apps/client` contains the browser and Telegram Mini App client.
- `apps/server` contains the Node/TypeScript API.
- `packages/shared` contains contracts shared across client and server.
