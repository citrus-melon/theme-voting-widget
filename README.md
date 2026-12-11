# Theme Voting Widget
Purpose-built (single-tenant) voting platform for deciding a theme from overlapping, combinable ideas, with a simple voter experience integrated into Telegram messenger.

## Features
* Simple web-based voting interface
* Telegram integration
    * Interface can be embedded as Telegram Mini App
    * Authentication through Telegram Mini App (fallback with "enter name" text box)
* Live collection/autosave of partial responses
* Simple configuration

## Voting Scheme
* There are several partial themes, each represented by an image
* A theme is defined as a combination of one or more partial themes
* Each voter proposes any number of distinct themes
* The responses are aggregated into two results:
    * Theme approval: the number of voters who submitted a particular theme
    * Theme compatibility: the number of voters who submitted any inclusive superset of a particular theme

## Deployment

### Prerequisites

- Node.js 20 or newer
- pnpm 9 or newer
- HTTPS for production, especially for Telegram Mini App launches
- Persistent writable storage for SQLite

### Environment configuration

Set these variables in the service environment or a process manager. `.env.example`
is a template, not an automatically loaded environment file.

| Variable | Required | Purpose |
| --- | --- | --- |
| `PORT` | No | API listen port; default `3001` |
| `SQLITE_PATH` | No | SQLite database path; default `data/votes.sqlite` |
| `THEME_CONFIG_PATH` | No | Theme JSON path; default `config/themes.json` |
| `TELEGRAM_BOT_TOKEN` | Telegram only | Bot token used to verify Mini App launches and send invitations |
| `TELEGRAM_WEB_APP_URL` | Telegram only | Public HTTPS URL of the deployed client |
| `VITE_API_BASE_URL` | Usually no | API URL override at client build time; production defaults to same-origin |

Keep `TELEGRAM_BOT_TOKEN` private. `TELEGRAM_WEB_APP_URL` must be an HTTPS
URL that points to the deployed client and is used as the fixed Mini App URL.

### Content configuration

Copy [config-example/themes.example.json](config-example/themes.example.json)
to `config/themes.json`, then edit it for the deployment. Both
`config/themes.json` and its referenced images are intentionally external to the
normal source build.

- `partialThemes`: assign each theme a stable, non-empty `id`, an `image` URL,
  and numeric `sortOrder`.
- `strings`: provide all UI strings required by `config-example/themes.example.json`.
- Place referenced images under `apps/client/public/themes/` before building.
  Deploy them with `apps/client/dist`.

Use stable theme IDs; they identify stored responses as well as presentation.
Changing an image or display text does not change response IDs. Removing a theme
preserves its IDs in existing proposals but hides it from new voting and the
theme builder. `/api/config-status` reports the count of affected voters.

### Build and startup

```sh
pnpm install --frozen-lockfile
pnpm build
```

Deploy `apps/client/dist/` as the static web root. Start the API process with:

```sh
node apps/server/dist/index.js
```

The Node server listens on `0.0.0.0` on `PORT`. The reverse proxy should serve
`/` and static assets from `apps/client/dist/`, and `/health` and `/api/*` from
the Node server. Use one HTTPS origin so the client uses same-origin API calls
and `VITE_API_BASE_URL` is unnecessary. Use a cross-origin API override only
when required; the API must then be reachable by browser CORS and protected by
HTTPS.

### Endpoints and network boundaries

| Endpoint or route | Access |
| --- | --- |
| `/api/telegram/auth`, `/api/responses/telegram/:identifier`, `/api/results/telegram/:identifier` | Signed Telegram `initData` or `x-telegram-init-data`; identity must match the authenticated Telegram user |
| `/api/responses/name/:identifier`, `/api/results/name/:identifier` | No application authentication; a name is the voter identity and may be impersonated |
| `/api/trusted/results` | Aggregates and all persisted responses, names, proposals, and timestamps; JSON by default, `?format=html` or `?format=csv`; no application login |

Route name-voter response and result paths, `/api/trusted/results`, and related
administrative access through a reverse proxy or network allowlist. They must
not be reachable outside the trusted network. The application cannot enforce
this boundary.

Telegram-authenticated routes require `TELEGRAM_BOT_TOKEN`; public application routes
needed by the client, such as `/api/config`, also remain available through the
normal reverse-proxy origin.

### Telegram invitation

Configure `TELEGRAM_BOT_TOKEN` and `TELEGRAM_WEB_APP_URL`, then send an
invitation to a private chat in which the bot can message the voter:

```sh
pnpm telegram:invite -- <chat-id>
```

### Data handling

The server creates and updates the SQLite database at `SQLITE_PATH` (default
`data/votes.sqlite`) and creates its parent directory if needed. Back up the
database and its containing storage according to the deployment retention policy;
the SQLite file is the source of persisted responses.

Do not replace or delete the database while it is in use. If theme configuration
changes, back up the database before deploying, and review `/api/config-status`
for removed-theme impact.

For local development setup, Telegram Mini App testing, and validation commands,
see [dev-docs/development.md](dev-docs/development.md).

## Development
See [dev-docs/development.md](dev-docs/development.md) for development setup, conventions, and documentation.

### Tech stack
* Typescript
* pnpm
* Node
* SQLite