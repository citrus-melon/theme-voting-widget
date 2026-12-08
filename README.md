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

## Development
See dev-docs for development setup and more info

### Tech stack
* Typescript
* pnpm
* Node
* SQLite

## Development

See [dev-docs/development.md](dev-docs/development.md) for prerequisites,
workspace commands, and the local client/server URLs.