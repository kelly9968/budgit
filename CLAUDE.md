# Budgie

Budgie is a Google Sheets-backed budgeting app with a separate public marketing site.

## Layout

- `demo/` — the production React + TypeScript + Vite app.
- `marketing/` — the static marketing site.
- `index.html` and other root files — the original upstream single-file prototype; not deployed.

## Deployments

| Site | CapRover app | Domain | Deploy |
|---|---|---|---|
| Product app | `budgie` | `app.budgie.help` | `cd demo && ./deploy.sh` |
| Marketing | `budgie-marketing` | `budgie.help` | `cd marketing && ./deploy.sh` |

Both domains terminate TLS at Cloudflare and reach CapRover over the tunnel's HTTP ingress rules. Do not enable CapRover SSL for them.

The app's Google OAuth client and browser API key must allow `https://app.budgie.help` (the API key referrer pattern is `https://app.budgie.help/*`). Vite's Google/OpenRouter values are public client-side build args configured on the `budgie` app in CapRover.

## Data contract

The user's chosen Google Sheet is the source of truth. Existing tabs can map arbitrary columns to date, amount, note, category, and sub-category. Read-only connections must never issue a Sheets write. Two-way connections store budget/category metadata in the configured app-managed metadata tab.

## Boy purchase sign-in

`demo/purchase-login.html` is a separate, small Vite entry used by Patchboy and SplitBoy.
It reuses Budgie's deployed `VITE_GOOGLE_CLIENT_ID` and its already-authorized
`https://app.budgie.help` origin. It loads only Google Identity Services, with no Sheets,
Drive, budget data, or Budgie app imports. No new Google Console origins are required.
The referring product opens a popup with its exact origin and a nonce in the URL fragment.
The bridge immediately removes that fragment, displays Google's official sign-in button,
and returns the ID token only to the allowed opener origin using `postMessage`.
The product server verifies the token and nonce before creating its own session.
The production allowlist is patch.boy.dev, split.boy.dev, splitboy.com and app.splitboy.com.
The separate entry is no-store and uses `unsafe-none` opener policy; product download pages
use `same-origin-allow-popups`. The budgeting app is unchanged.

Focused checks: `cd demo && npm run build` with the existing public Google client ID,
then `node qa/purchase-login.browser.mjs`. This exercises the real built bridge with a
Google SDK fixture, including unsupported origins and Google script failure/retry; it
never signs into a real Google account. Screenshots are ignored under `test-results/`.
