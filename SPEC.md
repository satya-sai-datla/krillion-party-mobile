# Krillion Puffer Party — Mobile Latency & Visibility Polish (`krillion-party-mobile` v2)

## Design Mandate (Audited Against Live Production `krillion.io/party`)
Krillion's production app **already** implements `keyboardBehavior: "resize"` (`[data-visual-viewport]`, `--kr-viewport-top`, `--kr-viewport-height`) and dynamic ring layout (`L.cardBottom()` + `ResizeObserver`), so the keyboard no longer blocks the prompt by default.

Therefore this patch MUST:
1. **Preserve 100% of default graphics & layout** — NEVER hide, remove, reparent, or replace `.ds-card`, `.ds-hud`, `.pf-ring`, `.pf-world`, `.pf-reef`, `.ds-sea`, `.ds-fore`, `.ds-crt`, `.pf-puffer`, `.pf-spr`, `.pf-perch`, or `.ds-dock`.
2. **Zero regressions** — NEVER fight Krillion's `[data-visual-viewport]`, NEVER overlap `.pf-leave` (`top:61px;left:49px`), `.ds-mute` (`top:70px;right:60px`), `.pf-chat-btn` (`top:70px;right:10px`), `.pf-chat-sheet`, lobby, door, round-end feedback, or Turnstile CAPTCHA. Instant 1-tap bypass restores 100% stock behavior.
3. **Massive real mobile LATENCY wins** — faster tap/send, zero accidental keyboard dismiss, zero iOS auto-zoom, lower reflow overhead.
4. **Massive real mobile VISIBILITY wins** — native-styled used-answers ticker + live pre-submit duplicate radar + peripheral YOUR TURN dock glow + crisp text contrast over reef.

---

## Real `krillion.io/party` DOM & Geometry Contract (Verified Against Production)
- `.kr-ad-layout` (sets `[data-visual-viewport]`, `--kr-viewport-top`, `--kr-viewport-height`, `--kr-ad-bottom`, `--kr-ad-dock-lift`)
- `.ds-root.pf-root` (`data-mode="door" | "lobby" | "round"`, `data-phase="preview" | "answering" | "feedback"`, `data-loading`)
- `.ds-hud` (top 0..56px)
- Top chrome buttons (mobile `<=1099px`):
  - site menu: `top: 61px; left: 5px`
  - `.pf-leave`: `top: 61px; left: 49px; width: 44px; height: 44px`
  - `.ds-mute`: `top: 70px; right: 60px; height: 30px`
  - `.pf-chat-btn`: `top: 70px; right: 10px; width: 40px; height: 30px`
  - **Safe slot for tiny `M+` toggle pill**: `top: 70px; right: 108px; height: 30px` (never collides with `.ds-mute` or `.pf-chat-btn` or `.ds-card` at `top: 102px`!).
- `.ds-card.ds-px` (`top: 102px`, `.rnd`, `.prompt`, `.hint`)
- `.pf-world` -> `.pf-ring` -> `.pf-seat` (`.pf-seat.hold`, `.pf-seat.me`, `.pf-name`, `.pf-say.ds-chip.ds-px` with `.on.ok` / `.on.bad` / `.on.caret` / `.on.rest`)
- `.pf-status` (`bottom: calc(86px + env(safe-area-inset-bottom) + var(--kr-ad-bottom,0px) + var(--kr-ad-dock-lift,0px))`)
- `.ds-reject` (same bottom formula as `.pf-status`)
- `.ds-dock` (`.ds-dock.hot` when it's your turn) -> `.ds-dock-inner` -> `.ds-sonar-wrap`, `.ds-input-col` (`input.ds-input`, `.ds-fuse`), `button.ds-dive-btn`
- `.pf-chat-sheet` (mobile chat overlay)

---

## Core v2 Features (`src/patch.js` + `src/patch.css`)

### 1. Latency Optimizations (Zero Visual Side-Effects)
- **`touch-action: manipulation` & `overscroll-behavior: none`**: Applied on `.pf-root`, `.ds-dock`, `.ds-dive-btn`, `.ds-input`, and game controls to kill iOS Safari 300ms double-tap delay and rubber-band scroll jank.
- **Instant-Fire `SEND` (`pointerdown` Fast-Submit)**:
  - Captures primary `pointerdown` on `.ds-dive-btn:not(:disabled)` when `enabled && mode === 'round'` and `.ds-input` has non-empty trimmed text.
  - Calls `e.preventDefault()` (keeps keyboard open), immediately triggers `.ds-dive-btn.click()`, and suppresses the trailing synthetic `click` within 280ms so it **never** double-submits (and increments `state.stats.fastSubmits` for observability).
- **Zero-Dismiss Keyboard Retention**:
  - When `enabled && mode === 'round'` and `.ds-input` is focused and `.pf-chat-sheet` is NOT present, `pointerdown` on non-interactive stage background (`.pf-world`, `.pf-ring`, `.ds-stage`, `.ds-card`, `.ds-hud`, `.pf-status` — strictly excluding `button, a, input, textarea, select, summary, details, label, [role="button"], .pf-chat-sheet, .pf-panel`) calls `e.preventDefault()` so brushing the board never drops the iOS keyboard.
  - Tapping anywhere inside `.ds-dock` (excluding `.ds-dive-btn`) focuses `.ds-input` (`{preventScroll: true}`) on `pointerdown` if not disabled.
- **Zero iOS Auto-Zoom**: Enforces `font-size: max(16px, 1em)` on `.pf-root .ds-input` and `.pf-chat-in input` on coarse pointers (`@media (pointer: coarse)`).
- **Passive iOS Scroll-Drift Guard**: Only if `enabled && kbOpen && mode === 'round'` and `window.scrollY > 0` (and active element is `.ds-input`), gently resets `window.scrollTo(0, 0)` on visualViewport resize/scroll. **NEVER** overrides `.kr-ad-layout[data-visual-viewport]` positioning!
- **Layout Containment & rAF Coalescing**: `contain: layout style` on `.ds-hud`, `.pf-status`, `.ds-dock`; all `MutationObserver` callbacks coalesce onto a single `requestAnimationFrame` pass.

### 2. Visibility Optimizations (100% Native Graphics Preserved)
- **Native-Styled Slim Used-Answers Ticker (`#krm-ticker`)**:
  - Mounted on `document.body` (100% React-reconciler safe), styled in Krillion's native `#0b1526e6` / `#1b3050` / `#e8f1ff` / `#4de3ff` / `#ff5d8f` palette.
  - Anchored dynamically directly above `.ds-dock` using `.ds-dock.getBoundingClientRect()` (or fallback `bottom: 72px`) so it aligns pixel-perfectly both on live `krillion.io/party` (with or without ads/visualViewport) and inside the simulator phone frame!
  - Shown ONLY when `enabled && mode === 'round' && phase !== 'feedback' && !loading && !chatOpen`.
  - Compact 30px single-row touch-scrollable strip by default (`USED N`, horizontal chips newest-first, expand/collapse button `▾`/`▴` that calls `pointerdown` `preventDefault()` so it never drops keyboard). Expanded height: max 96px wrapping grid.
  - Automatically lifts `.pf-status` and `.ds-reject` by `36px` (or expanded height) via `--krm-ticker-lift` while ticker is visible so `.pf-status` and `.ds-reject` NEVER overlap `#krm-ticker`!
- **Live Pre-Submit Duplicate Radar**:
  - Watches `.ds-input` `input` events; checks normalized text against `usedAnswers`:
    - **Exact match**: Highlights matching chip in amber `#ff9f43`, shows `⚠ SAID` badge in `#krm-ticker`, and adds `data-krm-dup="exact"` on `<html>` (tinting `.ds-input` border amber BEFORE submit!).
    - **Prefix match (3+ chars)**: Highlights matching chips subtly in cyan/gold (`match-prefix`) so players spot near-repeats while typing!
- **Peripheral `YOUR TURN` Glow & Readability Contrast**:
  - When `enabled && mode === 'round'`, `.ds-dock.hot .ds-input` gets a crisp subtle `#ff5d8f` focus/turn ring glow (using Krillion's own `--pf-hold` color) so you immediately notice your turn while looking at the keyboard.
  - Crisp dark text-shadow contrast boost on `.pf-seat.hold .pf-name`, `.pf-say.on.ok`, and `.pf-status` (zero change to sprites, reef, puffer, card colors, or animations).
  - Subtle vertical padding trim on `.ds-card` ONLY when `kbOpen` and viewport height `< 540px` (`padding: 7px 14px 7px`), keeping `.ds-card` at its exact `top: 102px` position so Krillion's `ResizeObserver` naturally gives `.pf-ring` extra breathing room with zero overlap.
- **1-Tap Safe Bypass Pill (`#krm-fab`)**:
  - Positioned cleanly at `top: 70px; right: 108px; height: 30px` (right beside `.ds-mute` in matching Krillion dark-navy pixel style, never covering any Krillion control). Toggles `enabled` ON/OFF (`M+` / `M-`) without dismissing the keyboard!

### 3. API Contract (`window.__krillionMobileFix`)
- `enable()`, `disable()`, `toggle()`, `setSimulatedKeyboard(px)`, `resetAnswers()`, `destroy()`, `toast(msg)`
- `getState()` -> `{ enabled, kbOpen, mode, phase, chatOpen, category, turnText, isMyTurn, duplicateState, usedAnswers, tickerExpanded, stats: { fastSubmits, keptKeyboardFocus } }`
- `_helpers`: `{ normalizeAnswer, extractCategory, extractTurnInfo, computeViewportMetrics, dedupeAnswerList, detectDuplicate }`

### 4. Build & Distribution Contract (`npm run build`)
Unchanged output paths and placeholders:
- `docs/krillion-mobile-fix.js` (< 18 KB)
- `docs/krillion-mobile-fix.user.js` + `dist/userscript/krillion-mobile-fix.user.js`
- `docs/bookmarklet-loader.txt` + `docs/bookmarklet-inline.txt`
- `docs/index.html` from `src/index.template.html` (`{{VERSION}}`, `{{BASE_URL}}`, `{{BOOKMARKLET_LOADER}}`, `{{BOOKMARKLET_LOADER_JS}}`, `{{BOOKMARKLET_INLINE_JS}}`, `{{BUNDLE_SIZE_KB}}`)
