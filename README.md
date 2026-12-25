# Krillion Puffer Party · Mobile Fit

This is Enhanced Option 1: a hosted JavaScript/CSS patch for the real `krillion.io/party` page, distributed as a bookmarklet or Userscript. v2 is a mobile latency and visibility polish pass: instant pointerdown SEND, keyboard retention, anti-zoom input sizing, native used-answer feedback, and a peripheral turn glow. It preserves 100% of Krillion's original graphics and layout, including the card, reef, puffer, ring, dock, chat, lobby, door, feedback, and Turnstile behavior; the 1-tap M+ bypass restores stock behavior instantly.

## v2 feature map

| Area | Behavior | Regression guard |
| --- | --- | --- |
| Latency | `pointerdown` SEND, `touch-action: manipulation`, no rubber-band drift | Keeps focus and suppresses the trailing synthetic click |
| Visibility | Native-styled `#krm-ticker`, live `⚠ SAID` duplicate radar, YOUR TURN dock glow | Sibling overlays only; original game graphics remain untouched |
| Mobile safety | 16px input guard, keyboard retention while brushing the board | Never fights Krillion `[data-visual-viewport]` resizing |
| Bypass | M+ pill at the audited safe slot | One tap toggles the patch off/on |

## Fast loop

```sh
npm run build                         # generate docs/ distribution files
BASE_URL=http://<lan-ip>:4173 npm run build
npm run dev                           # serve docs/ on Wi-Fi for a phone
npm test
```

To share publicly with friends at one permanent link, push this folder to a GitHub repo (`krillion-party-mobile`) and enable **Settings → Pages → Deploy from branch (`main`, `/docs`)**. Every future `npm run build` + `git push` automatically updates everyone's live bookmarklet and Userscript!

## Send it to friends

Send the generated `docs/index.html` URL. On the page, **Copy Bookmarklet**, create/edit any Safari or Chrome bookmark, paste the code, then open a party and tap it. This is zero-install and auto-updates. Friends who want it to run automatically can install `docs/krillion-mobile-fix.user.js` using iOS Safari Userscripts/Stay or Android/desktop Tampermonkey/Violentmonkey.

Use the **Interactive Simulator** link to test the mobile keyboard layout without joining a real room.

## File map

- `SPEC.md` — production DOM/CSS contract and distribution requirements.
- `src/patch.js`, `src/patch.css` — singleton mobile keyboard-fit patch.
- `src/index.template.html` — mobile-first share/install page template.
- `docs/index.html` — built share page; `docs/krillion-mobile-fix*.js` — build outputs.
- `docs/simulator.html` — standalone iPhone-style keyboard and game simulator.
- `scripts/build.mjs` — bundles the patch, bookmarklets, and Userscript.

Architecture: the patch observes production nodes and mounts only safe body-level overlays (`#krm-ticker`, `#krm-fab`). It does not hide, detach, reparent, or recolor Krillion's graphics, and it respects production `[data-visual-viewport]` geometry and chat overlays.
