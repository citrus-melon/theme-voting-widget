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
