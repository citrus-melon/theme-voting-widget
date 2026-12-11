# Development

## Prerequisites

- Node.js 20 or newer
- pnpm 9 or newer

For environment variables, content files, production build/startup, Telegram
configuration, SQLite handling, and trusted-network requirements, use the
[Deployment section](../README.md#deployment) in the README.

## Install and run

```sh
pnpm install
pnpm dev
```

The mobile web client is served by Vite at `http://localhost:5173`. The Node API
is available at `http://localhost:3001`; `GET /health` returns service status.

Use `.env.example` as the starting point for environment configuration.
The Node server does not automatically load this file; use it as a reference or
export the variables in the shell/process environment.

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
