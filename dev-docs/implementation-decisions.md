# Implementation Decisions

This document records selected implementation approaches. It should remain independent of the
behavioral requirements in `requirements.md`, where possible.

## Technology

* Use a conventional TypeScript/pnpm monorepo suitable for a mobile web app and Telegram Mini App.
* Use a simple Node/TypeScript server.
* Use SQLite for persistent application data.

## Configuration

* Store partial-theme configuration and static theme images in repository/configuration files.
* Treat partial-theme IDs as immutable identifiers.
* Changing an image changes presentation only and does not rewrite response data.
* When a partial theme is removed from configuration, preserve its data in existing responses and
  hide it from new votes and the theme builder.
* Show a migration warning to administrators when removed themes are detected or configuration is
  changed.

## Identity and persistence

* Represent each Telegram account or browser voter as one editable response.
* Treat an entered browser name as the voter identifier.
* Matching names load the same existing response, regardless of browser session.
* Use browser-session persistence to retain the current voter's name and response access.
* Do not provide impersonation protection for name-based browser voting.

## Telegram integration

* Validate Telegram Mini App `initData` before accepting a Telegram launch.
* Configure bot credentials through environment variables.
* Launch the app from a Telegram Mini App button with a fixed HTTPS URL configured by deployment.
* Implement the CLI message action using the configured Telegram bot.
* Verify the Telegram HMAC signature using `HMAC-SHA-256(key="WebAppData", message=bot_token)`
  as the secret key for the data-check-string HMAC. Require an `auth_date` no more than 24 hours
  old or 30 seconds in the future. Send the signed `initData` with Telegram response API requests
  and bind each request to the user ID derived from that data; never accept a client-supplied
  Telegram identity by itself.
* Keep name-based browser requests on their existing unauthenticated identity path.

## Response model

* Store the set of proposed themes as the underlying editable response.
* Derive each single-part theme approval from the presence of that proposal.
* Synchronize yes/no answers and single-part proposal changes through the proposal set.
* Allow multi-part proposals to remain independent of edits to initial approvals.
* Reject proposals that contain no partial themes.

## Trusted results endpoint

* Make aggregate and full-response data available only through a trusted-network endpoint.
* Rely on reverse-proxy or network allowlisting for endpoint access.
* Provide browser-friendly HTML and JSON representations.
* Offer CSV export as an optional convenience for trusted users.
* Count exact theme approval by the canonical proposal set.
* Count compatibility once per completed response when a response proposal
  contains the theme or an inclusive superset.
* Expose aggregate results through the existing voter identity routes; Telegram
  routes require signed launch data and name-voter routes rely on the trusted
  network boundary.
* Do not enforce completion at the aggregate API. The voter UI shows aggregate
  results only after the thanks/completion step.

## Response API

* Use `GET /api/responses/:kind/:identifier` to retrieve one response.
* Use `PUT /api/responses/:kind/:identifier` for a complete proposals update and
  `PATCH` for autosave-style updates that omit unchanged fields.
* `kind` is either `name` or `telegram`; browser names are trimmed and used as
  case-sensitive identifiers, with no impersonation protection.
* Retrieval does not create data. Updates create or replace a response for the
  identity and canonicalize proposals.
* Submitted proposals may preserve a removed theme only in an existing response.
  Unknown theme IDs cannot be introduced through the API.
