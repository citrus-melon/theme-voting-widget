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

### Containerized Deployment
1. Create a deployment folder and copy [compose.yaml](compose.yaml) to it.
2. Create `themes.json` based on [config-example/themes.example.json](config-example/themes.example.json)
3. Create `themes/` and add referenced images
4. Set environment variables based on [.env.example](.env.example)
    | Variable | Default | Purpose |
    | --- | --- | --- |
    | `IMAGE_TAG` | `latest` | Select a published image tag, such as `v1.2.3`, to pin a deployment |
    | `HTTP_PORT` | `8080` | Host port for Nginx |
    | `THEME_CONFIG_FILE` | `./themes.json` | Host path to theme JSON |
    | `THEME_IMAGES_DIR` | `./themes` | Host directory containing theme images |
    | `TELEGRAM_BOT_TOKEN` | empty | Bot token for Mini App authentication and invitation delivery |
    | `TELEGRAM_WEB_APP_URL` | empty | Public HTTPS URL of the deployed Mini App |
5. Pull and start the stack:
    ```sh
    docker compose pull
    docker compose up -d
    docker compose logs -f
    ```
6. The containerized application listens on port `8080` by default. Expose endpoints according to the recommendations below.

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

### Sending Telegram invitation

Configure `TELEGRAM_BOT_TOKEN` and `TELEGRAM_WEB_APP_URL` environment variables, then send an
invitation to a private chat in which the bot can message the voter:

```sh
docker compose exec api node apps/server/dist/telegram-invite.js <chat-id>
```

Or if deployed from source:
```sh
pnpm telegram:invite -- <chat-id>
```

### Manual deployment from source
#### Prerequisites
- Node.js 22.12 or newer
- pnpm 9 or newer
- Reverse proxy/web server for client
- HTTPS for production, especially for Telegram Mini App launches
- Persistent writable storage for SQLite


Copy [config-example/themes.example.json](config-example/themes.example.json)
to `config/themes.json`, edit it, and place referenced image files under
`apps/client/public/themes/` before building.

Build the application:

```sh
pnpm install --frozen-lockfile
pnpm build
```

Configure these environemnt variables for the API server. They are
not automatically loaded from `.env.example`.

| Variable | Required | Purpose |
| --- | --- | --- |
| `PORT` | No | API listen port; default `3001` |
| `SQLITE_PATH` | No | SQLite database path; default `data/votes.sqlite` |
| `THEME_CONFIG_PATH` | No | Theme JSON path; default `config/themes.json` |
| `TELEGRAM_BOT_TOKEN` | Telegram only | Bot token used to verify Mini App launches and send invitations |
| `TELEGRAM_WEB_APP_URL` | Telegram only | Public HTTPS URL of the deployed client |
| `VITE_API_BASE_URL` | Usually no | API URL override at client build time; production defaults to same-origin |

Configure your reverse proxy/web server to deploy `apps/client/dist/` as the static web root, and `/health` and `/api/*` to the API server (which listens on `0.0.0.0` on `PORT`).

Finally, start the API:

```sh
node apps/server/dist/index.js
```



## Development
See [dev-docs/development.md](dev-docs/development.md) for development setup, conventions, and documentation.

### Tech stack
* Typescript
* pnpm
* Node
* SQLite