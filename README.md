# Krillion Party Mobile Fix

One lightweight auto-updating Userscript (`krillion-mobile-fix.user.js`) that fixes mobile keyboard jumping and input latency on `https://krillion.io/party` **without changing a single pixel of Krillion's default graphics or UI**.

## Download (1 link for friends)
**https://satya-sai-datla.github.io/krillion-party-mobile/**

## What it fixes (100% invisible)
- **Stops screen jumping on keyboard open/typing**: Locks outer `html`/`body` scroll and non-scrollable `touchmove` during active rounds, clamps iOS Safari focus scroll drift (`scrollTo(0, 0)` + `--kr-viewport-top: 0px`), and removes dead safe-area bottom padding under `.ds-dock` while the keyboard is up.
- **Stops accidental keyboard drop-and-jump**: Brushing non-interactive stage areas while typing no longer blurs `.ds-input` (buttons, links, chat, and scrollable panels remain untouched).
- **Eliminates tap & send lag**: Instant `pointerdown` SEND (no 50–120ms release delay, zero double-submit), `touch-action: manipulation` (no 300ms delay), `font-size: max(16px, 1em)` (no iOS auto-zoom), and `contain: layout style`.

## Dev / Push Updates
```bash
npm run build && npm test
git add -A && git commit -m "update" && git push
```
Friends' Userscript auto-updates via `@updateURL`.
