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

## Telegram Mini App

Set `TELEGRAM_BOT_TOKEN` to the bot token and `TELEGRAM_WEB_APP_URL` to the
public HTTPS URL of the deployed client. The bot token is used by the server to
verify each Mini App launch and must remain private. Telegram launches must come
from the Mini App button so the client receives signed launch data; ordinary
browser visitors continue to vote by entering a name.

Send an invitation button to a private chat where the bot can message the voter:

```sh
pnpm telegram:invite -- <chat-id>
```

The command sends a Telegram message containing a button that opens the
configured Mini App URL. The chat ID is required as the command argument.

Theme data is maintained outside version control in `config/themes.json`.
Images referenced by the configuration are served from
`apps/client/public/themes/`; provision those images before building the client.
Both paths are gitignored, so provide them when setting up a fresh checkout and
include them in deployment. Voter responses are stored in SQLite at `SQLITE_PATH`
(default: `data/votes.sqlite`). Removing a configured theme preserves its IDs in
existing proposals but hides them from new voting; use the configuration-status
warning to identify migration impact.

## Results and reporting

The voter-facing results UI loads `GET /api/results/:kind/:identifier` after the
voter completes the flow. Telegram requests require the existing signed
`x-telegram-init-data` header. Name-voter requests use the name identity path and
are intended to be reachable only from the trusted network. The route does not
create missing responses and does not use a server-side completion gate; the
browser flow controls when aggregates are shown.

Trusted administrators can read full results from:

- `GET /api/trusted/results` for JSON
- `GET /api/trusted/results?format=html` for browser-friendly HTML
- `GET /api/trusted/results?format=csv` for CSV download

The trusted routes expose every persisted response, including voter names,
proposals, completion state, and update timestamps. They must remain behind a
reverse proxy or network allowlist. The application does not provide login for
these routes.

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
