# 0005. Bearer JWT, held in memory on the client

- Status: Accepted
- Date: 2026-12-11

## Context

The API needs stateless authentication that works for a separately hosted single-page app
(web and API on different origins). The token has to live somewhere in the browser.

## Decision

- The API issues a short-lived HS256 JWT (`JWT_EXPIRES_IN`, one hour by default) on
  register and login, carrying the user id and role. Clients send it as
  `Authorization: Bearer <token>`.
- The web client keeps the token in memory and mirrors it to `sessionStorage`, so a page
  reload in the same tab keeps the user signed in and closing the tab signs them out.
- Roles in the token decide what the UI shows, but every admin route checks the role on the
  server again.

## Alternatives considered

**httpOnly, Secure, SameSite cookie.** Scripts cannot read it, which removes token theft by
XSS. But with web and API on different sites it needs `SameSite=None`, credentialed CORS
and CSRF protection, and some browsers block third-party cookies. That is more moving parts
than this project needs.

## Consequences

- No CSRF exposure, because the browser never attaches the token automatically.
- An XSS bug could read the token from memory or `sessionStorage`. This is limited by
  React's output escaping, helmet's Content-Security-Policy on the API, and the one-hour
  expiry.
- There is no refresh token: users sign in again after expiry. A refresh flow with an
  httpOnly cookie is the natural next step if sessions need to last longer.
