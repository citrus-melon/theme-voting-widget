# Requirements
See README.md first for high-level overview and feature list.

## Configuration
* Simple configuration implementation (for example, configuration files may be sufficient)
* Specify partial themes by id and image
* Specify partial theme sort order
* Modifying configuration should not break existing data
    * Removing a partial theme must not invalidate or remove it from existing responses, although removed themes should be hidden from new-voter and theme-builder flows

## Data Model
* Initial yes/no approvals and freeform proposals represent the same underlying proposal data
    * Answering yes for a partial theme adds or retains the corresponding single-part theme proposal, answering no removes the corresponding single-part theme proposal
    * Editing or removing a single-part proposal in the freeform section is reflected in the initial approval view
* Editing or changing an initial approval does not otherwise remove distinct multi-part theme proposals
* A theme proposal must contain at least one partial theme

## Data Collection
* Responses are autosaved/synced to server in real time

## Authentication and Telegram integration
* Voting interface can be embedded as Telegram mini-app
    * Integrated authentication
    * CLI action to send a Telegram message containing a Mini App button
    * The app should reject direct or unauthenticated launch attempts outside the button entry flow
* Voting interface can also be accessed outside of Telegram
    * Authentication by entering name (treated as unique identifier, not merely display names)
    * Entering an existing name loads that voter's existing response across browser sessions (no impersonation/security protection)
    * Browser session persistence
* Each Telegram account or name has one editable response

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
* Aggregate theme approval and theme compatibility results are displayed at end of voting flow (and not before it is coplete)
* Separate non-Telegram endpoint exposes aggregate theme approval and compatibility results plus full response data (including voter names)

## Constraints and scope
* Assume modern browser support
* Single-tenant is enough
* Assume admins have technical/dev background
* The non-Telegram endpoint will be restricted to a trusted network through a reverse proxy/network allowlist
    * No application-level login is required for the trusted-network endpoint
