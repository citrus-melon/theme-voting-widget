# Requirements
See README.md first for high-level overview and feature list.

## Configuration and data
* Simple configuration implementation (for example, configuration files may be sufficient)
* Specify partial themes by id and image
* Specify partial theme sort order
* Modifying configuration should not break existing data
* Responses are autosaved/synced to server in real time

## Authentication and Telegram integration
* Voting interface can be embedded as Telegram mini-app
    * Integrated authentication
    * CLI action to send message containing button that launches app
    * App should not be accessible other than from such a button
* Voting interface can also be accessed outside of Telegram
    * Authentication/account creation by entering name (no security/password)
    * Browser session persistence

## UI
* Strings should be configurable (similar to localization)
* Consistent minimalist, compact design
* Flat, borderless, neutral theme with green accent
* Mobile-first

## Navigation
* Voters can navigate backwards and forwards
* Voters can always edit previous responses
* Voters can see their progress through the flow

## Voting experience flow
1. Intro page with configurable strings
2. Name input page for non-Telegram users
3. Initial approvals section: one page per partial theme, with yes/no. Answering yes is equivalent to proposing a theme containing only that partial theme.
4. Freeform proposal section:
    * When there are no multi-partial-theme themes: display the theme builder
    * Otherwise: List of proposed themes, with ability to add, delete, and edit each theme. Adding/editing opens the theme builder. Single-part themes are listed in a separate section to avoid confusion, but are functionally treated the same
5. Thanks/done page
6. Aggregate results page

## Theme builder
* Gallery of all partial theme images: clicking toggles selection. A smaller button opens a lightbox with the image and button to select/deselect
* Preview of selected partial theme images displayed side by side

## Aggregate results
* Aggregate theme approval and theme compatibility results are displayed at end of voting flow
* Separate non-Telegram endpoint with aggregate results and full data

## Constraints and scope
* Assume modern browser support
* Single-tenant is enough
* Assume admins have technical/dev background
* Assume non-Telegram endpoint will only be accessible to trusted users by network