// ==UserScript==
// @name         Krillion Party Mobile Polish
// @namespace    https://satya-sai-datla.github.io/krillion-party-mobile
// @version      1.1.0
// @description  Lower mobile latency and higher visibility for krillion.io/party without changing default graphics.
// @match        https://krillion.io/party*
// @updateURL    https://satya-sai-datla.github.io/krillion-party-mobile/krillion-mobile-fix.user.js
// @downloadURL  https://satya-sai-datla.github.io/krillion-party-mobile/krillion-mobile-fix.user.js
// @run-at       document-idle
// @grant        none
// ==/UserScript==
(() => {
const W = window;
const D = document;
const CSS_TEXT = "#krm-ticker,#krm-fab,#krm-toast{font-family:system-ui,-apple-system,BlinkMacSystemFont,sans-serif;box-sizing:border-box;z-index:2147483000}html[data-krm-enabled=\"true\"] .pf-root,html[data-krm-enabled=\"true\"] .ds-dock,html[data-krm-enabled=\"true\"] .ds-dive-btn,html[data-krm-enabled=\"true\"] .ds-input,html[data-krm-enabled=\"true\"] .pf-root button,html[data-krm-enabled=\"true\"] .pf-root a{touch-action:manipulation;-webkit-tap-highlight-color:transparent}html[data-krm-enabled=\"true\"][data-krm-mode=\"round\"],html[data-krm-enabled=\"true\"][data-krm-mode=\"round\"] body,html[data-krm-enabled=\"true\"][data-krm-mode=\"round\"] .pf-root{overscroll-behavior:none}html[data-krm-enabled=\"true\"] .ds-hud,html[data-krm-enabled=\"true\"] .pf-status,html[data-krm-enabled=\"true\"] .ds-dock{contain:layout style}#krm-ticker{position:fixed;display:none;background:#0b1526eb;color:#e8f1ff;border:1px solid #1b3050;border-radius:8px;padding:0 6px;height:32px;align-items:center;gap:6px;overflow:hidden;box-shadow:0 2px 10px #02050c80}#krm-ticker.visible{display:flex}#krm-ticker.expanded{flex-direction:column;align-items:stretch;height:auto;max-height:96px;padding:4px 7px;gap:4px}#krm-ticker .krm-head{display:flex;align-items:center;gap:5px;flex:none;white-space:nowrap}#krm-ticker.expanded .krm-head{width:100%;justify-content:space-between}#krm-ticker .krm-head-left{display:flex;align-items:center;gap:5px}#krm-ticker .krm-count{color:#4de3ff;font-size:11px;font-weight:800;letter-spacing:.04em}#krm-ticker .krm-badge{color:#ff9f43;font-size:11px;font-weight:800;letter-spacing:.03em}#krm-ticker .krm-badge:empty{display:none}#krm-ticker .krm-expand,#krm-fab{border:1px solid #1b3050;border-radius:6px;background:#0b1526cc;color:#e8f1ff;font:inherit;font-weight:700;cursor:pointer;touch-action:manipulation;-webkit-tap-highlight-color:transparent;display:inline-flex;align-items:center;justify-content:center}#krm-ticker .krm-expand{height:22px;min-width:24px;padding:0 5px;font-size:11px;background:#101d33}#krm-ticker .krm-chips{display:flex;align-items:center;gap:5px;flex:1;min-width:0;flex-wrap:nowrap;overflow-x:auto;scrollbar-width:none;-webkit-overflow-scrolling:touch}#krm-ticker .krm-chips::-webkit-scrollbar{display:none}#krm-ticker.expanded .krm-chips{flex-wrap:wrap;align-items:flex-start;max-height:62px;overflow-y:auto;overflow-x:hidden}#krm-ticker .krm-chip{flex:none;white-space:nowrap;padding:2px 8px;border-radius:10px;background:#152941;border:1px solid #243f61;color:#e8f1ff;font-size:12px;line-height:1.25}#krm-ticker .krm-chip.match-exact{background:#ff9f43;border-color:#ffd166;color:#1b0f04;font-weight:800}#krm-ticker .krm-chip.match-prefix{background:#123850;border-color:#4de3ff;color:#b8f4ff}#krm-ticker .krm-empty{opacity:.65;font-size:11px;white-space:nowrap}#krm-fab{position:fixed;top:70px;right:108px;width:36px;height:30px;padding:0;font-size:11px;letter-spacing:.04em;box-shadow:0 0 0 2px #060d1ae6}#krm-fab[data-active=\"true\"]{color:#4de3ff;border-color:#2b4f73}#krm-fab[data-active=\"false\"]{color:#7d93b8;opacity:.8}#krm-toast{position:fixed;left:50%;top:64px;display:none;transform:translateX(-50%);padding:6px 12px;border-radius:14px;background:#0b1526f2;color:#e8f1ff;border:1px solid #2b4f73;font-size:12px;font-weight:700;pointer-events:none;white-space:nowrap}#krm-toast.show{display:block}html[data-krm-enabled=\"true\"][data-krm-mode=\"round\"] .pf-seat.hold .pf-name,html[data-krm-enabled=\"true\"][data-krm-mode=\"round\"] .pf-say.on.ok,html[data-krm-enabled=\"true\"][data-krm-mode=\"round\"] .pf-status{text-shadow:0 1px 2px #000,0 0 4px #000c}html[data-krm-enabled=\"true\"][data-krm-mode=\"round\"] .ds-dock.hot .ds-input{box-shadow:0 0 0 1.5px #ff5d8f,0 0 10px #ff5d8f88}html[data-krm-enabled=\"true\"][data-krm-kb=\"open\"][data-krm-short-vv=\"true\"][data-krm-mode=\"round\"] .ds-card{padding-top:7px;padding-bottom:7px}html[data-krm-ticker-visible=\"true\"] .pf-status,html[data-krm-ticker-visible=\"true\"] .ds-reject{transform:translateY(calc(-1 * var(--krm-ticker-lift,0px)))}html[data-krm-enabled=\"true\"][data-krm-dup=\"exact\"] .ds-input{border-color:#ff9f43!important;box-shadow:0 0 0 1.5px #ff9f43,0 0 10px #ff9f4380!important}@media (pointer:coarse){html[data-krm-enabled=\"true\"] .pf-root .ds-input,html[data-krm-enabled=\"true\"] .pf-chat-in input{font-size:max(16px,1em)}}";
const q = (s, r = D) => r?.querySelector?.(s) || null;
const qa = (s, r = D) => (r ? [...(r.querySelectorAll?.(s) || [])] : []);
const txt = (e) => (e?.textContent || "").trim();
function normalizeAnswer(v) {
return String(v ?? "").trim().toLowerCase().replace(/\s+/g, " ");
}
function extractCategory(root = D) {
return txt(q(".ds-card .prompt", root)) || txt(q(".ds-card .rnd", root));
}
function extractTurnInfo(root = D) {
const mine = q(".pf-seat.me.hold", root);
const hold = q(".pf-seat.hold", root);
const status = txt(q(".pf-status", root));
return {
isMyTurn: !!mine || !!q(".ds-dock.hot", root),
turnText: mine
? "YOUR TURN"
: hold
? (txt(q(".pf-name", hold)) || "Player") + "'s turn"
: status,
};
}
function computeViewportMetrics(win = W, simulatedKb = 0) {
const vv = win.visualViewport;
const ih = win.innerHeight || 0;
const top = vv?.offsetTop || 0;
const h = simulatedKb > 0 ? Math.max(240, ih - simulatedKb) : vv?.height || ih;
const kb = Math.max(0, ih - h);
return {
vvTop: top,
vvHeight: h,
kbHeight: kb,
kbOpen: simulatedKb > 0 || kb > 100,
};
}
function dedupeAnswerList(list) {
const out = [];
const seen = new Set();
for (const a of list || []) {
const normalized = a.normalized || normalizeAnswer(a.text);
if (normalized && !seen.has(normalized)) {
seen.add(normalized);
out.push({ ...a, normalized });
}
}
return out;
}
function detectDuplicate(value, list) {
const n = normalizeAnswer(value);
if (!n) return { state: "none", normalized: n, matches: [] };
const exact = (list || []).filter(
(a) => (a.normalized || normalizeAnswer(a.text)) === n
);
if (exact.length) return { state: "exact", normalized: n, matches: exact };
if (n.length >= 3) {
const matches = (list || []).filter((a) => {
const cand = a.normalized || normalizeAnswer(a.text);
return cand.startsWith(n) || n.startsWith(cand);
});
if (matches.length) return { state: "prefix", normalized: n, matches };
}
return { state: "none", normalized: n, matches: [] };
}
const helpers = {
normalizeAnswer,
extractCategory,
extractTurnInfo,
computeViewportMetrics,
dedupeAnswerList,
detectDuplicate,
};
if (W.__krillionMobileFix) {
W.__krillionMobileFix.enable();
W.__krillionMobileFix.toast("Mobile Polish Active");
return;
}
const state = {
enabled: true,
kbOpen: false,
mode: "door",
phase: "",
chatOpen: false,
loading: false,
category: "",
turnText: "",
isMyTurn: false,
duplicateState: "none",
usedAnswers: [],
tickerExpanded: false,
simulatedKb: 0,
stats: { fastSubmits: 0, keptKeyboardFocus: 0 },
};
const api = {
_helpers: helpers,
getState: () => ({
...state,
usedAnswers: state.usedAnswers.map((x) => ({ ...x })),
stats: { ...state.stats },
}),
enable,
disable,
toggle,
setSimulatedKeyboard,
resetAnswers,
destroy,
toast,
};
W.__krillionMobileFix = api;
let observers = [];
let cleanups = [];
let raf = 0;
let toastTimer = 0;
let lastFast = 0;
function ensureNode(id, tag = "div") {
let n = D.getElementById(id);
if (!n) {
n = D.createElement(tag);
n.id = id;
D.body.appendChild(n);
}
return n;
}
const ui = {
ticker: ensureNode("krm-ticker", "div"),
fab: ensureNode("krm-fab", "button"),
toast: ensureNode("krm-toast", "div"),
};
ui.ticker.setAttribute("role", "region");
ui.ticker.setAttribute("aria-label", "Used answers");
ui.ticker.innerHTML =
'<div class="krm-head"><span class="krm-head-left"><span class="krm-count"></span><span class="krm-badge"></span></span><button type="button" class="krm-expand" aria-label="Expand used answers">▾</button></div><div class="krm-chips"></div>';
ui.fab.setAttribute("type", "button");
ui.fab.setAttribute("aria-label", "Toggle Krillion Mobile Polish");
ui.fab.textContent = "M+";
function closest(e, sel) {
const t = e?.target;
if (t && typeof t.closest === "function") return t.closest(sel);
return null;
}
function guardTap(el, fn) {
if (!el) return;
if (W.PointerEvent) {
el.addEventListener(
"pointerdown",
(e) => {
if (e.isPrimary === false || (typeof e.button === "number" && e.button !== 0)) return;
e.preventDefault();
fn(e);
},
{ passive: false }
);
el.addEventListener("mousedown", (e) => e.preventDefault(), { passive: false });
} else {
el.addEventListener(
"mousedown",
(e) => {
e.preventDefault();
fn(e);
},
{ passive: false }
);
}
}
guardTap(q(".krm-expand", ui.ticker), () => {
state.tickerExpanded = !state.tickerExpanded;
render();
});
guardTap(ui.fab, toggle);
function toast(msg = "Mobile Polish Active") {
ui.toast.textContent = msg;
ui.toast.classList.add("show");
clearTimeout(toastTimer);
toastTimer = setTimeout(() => ui.toast.classList.remove("show"), 1100);
}
function currentMode() {
return q(".ds-root.pf-root")?.dataset?.mode || "door";
}
function currentPhase() {
return q(".ds-root.pf-root")?.dataset?.phase || "";
}
function isTickerVisible() {
return (
state.enabled &&
state.mode === "round" &&
state.phase !== "feedback" &&
!state.loading &&
!state.chatOpen
);
}
function isOwnOverlayNode(node) {
if (!node) return false;
const el = node.nodeType === 1 ? node : node.parentElement;
if (!el || typeof el.closest !== "function") return false;
return !!el.closest("#krm-ticker, #krm-fab, #krm-toast");
}
function isChatSheetOpen() {
const sheet = q(".pf-chat-sheet");
if (!sheet) return false;
if (sheet.getAttribute?.("aria-hidden") === "true") return false;
if (typeof W.getComputedStyle === "function") {
try {
const cs = W.getComputedStyle(sheet);
if (cs && (cs.display === "none" || cs.visibility === "hidden")) return false;
} catch {}
}
return true;
}
function schedule() {
if (raf) return;
let ran = false;
const fn = () => {
ran = true;
raf = 0;
capture();
render();
};
const id = (W.requestAnimationFrame || ((f) => W.setTimeout(f, 0)))(fn);
if (!ran) raf = id;
}
function capture() {
const cat = extractCategory();
if (cat && cat !== state.category) {
state.category = cat;
state.usedAnswers = [];
}
for (const el of qa(".pf-say.on.ok")) {
const value = txt(el);
const normalized = normalizeAnswer(value);
if (normalized && !state.usedAnswers.some((a) => a.normalized === normalized)) {
const seat = typeof el.closest === "function" ? el.closest(".pf-seat") : null;
state.usedAnswers.unshift({
text: value,
normalized,
player: txt(q(".pf-name", seat)),
ts: Date.now(),
});
}
}
}
function positionOverlays(m, tickerShown) {
const dock = q(".ds-dock");
const pfRoot = q(".ds-root.pf-root");
const dockRect = dock?.getBoundingClientRect?.();
const rootRect = pfRoot?.getBoundingClientRect?.();
if (dockRect && dockRect.width > 0) {
const tickerH = state.tickerExpanded
? Math.min(96, Math.max(64, ui.ticker.offsetHeight || 96))
: 32;
ui.ticker.style.left = `${Math.round(dockRect.left)}px`;
ui.ticker.style.width = `${Math.round(dockRect.width)}px`;
ui.ticker.style.right = "auto";
ui.ticker.style.bottom = "auto";
ui.ticker.style.top = `${Math.max(4, Math.round(dockRect.top - tickerH - 4))}px`;
} else if (rootRect && rootRect.width > 0) {
ui.ticker.style.left = `${Math.round(rootRect.left + 10)}px`;
ui.ticker.style.width = `${Math.round(Math.max(0, rootRect.width - 20))}px`;
ui.ticker.style.right = "auto";
ui.ticker.style.top = "auto";
ui.ticker.style.bottom = "72px";
} else {
ui.ticker.style.left = "10px";
ui.ticker.style.right = "10px";
ui.ticker.style.width = "auto";
ui.ticker.style.top = "auto";
ui.ticker.style.bottom = "72px";
}
if (rootRect && rootRect.width > 0) {
ui.fab.style.top = `${Math.round(rootRect.top + 70)}px`;
ui.fab.style.left = `${Math.max(8, Math.round(rootRect.right - 144))}px`;
ui.fab.style.right = "auto";
} else {
ui.fab.style.top = `${Math.round((m.vvTop || 0) + 70)}px`;
ui.fab.style.right = "108px";
ui.fab.style.left = "auto";
}
D.documentElement.style.setProperty(
"--krm-ticker-lift",
tickerShown ? (state.tickerExpanded ? "102px" : "38px") : "0px"
);
}
function render() {
state.mode = currentMode();
state.phase = currentPhase();
state.chatOpen = isChatSheetOpen();
state.loading = !!q(".ds-root.pf-root")?.hasAttribute?.("data-loading");
const turn = extractTurnInfo();
state.turnText = turn.turnText;
state.isMyTurn = turn.isMyTurn;
const m = computeViewportMetrics(W, state.simulatedKb);
state.kbOpen = m.kbOpen;
const tickerShown = isTickerVisible();
const root = D.documentElement;
root.dataset.krmEnabled = String(state.enabled);
root.dataset.krmKb = m.kbOpen ? "open" : "closed";
root.dataset.krmMode = state.mode;
root.dataset.krmShortVv = String(m.vvHeight < 540);
root.dataset.krmTickerVisible = String(tickerShown);
const inp = q(".ds-input");
const dup = detectDuplicate(inp?.value || "", state.usedAnswers);
state.duplicateState = dup.state;
if (dup.state === "exact") root.dataset.krmDup = "exact";
else delete root.dataset.krmDup;
ui.ticker.classList.toggle("visible", tickerShown);
ui.ticker.classList.toggle("expanded", state.tickerExpanded);
const countEl = q(".krm-count", ui.ticker);
const expandEl = q(".krm-expand", ui.ticker);
const badgeEl = q(".krm-badge", ui.ticker);
if (countEl) countEl.textContent = `USED ${state.usedAnswers.length}`;
if (expandEl) expandEl.textContent = state.tickerExpanded ? "▴" : "▾";
if (badgeEl) badgeEl.textContent = dup.state === "exact" ? "⚠ SAID" : "";
const chips = q(".krm-chips", ui.ticker);
if (chips) {
chips.innerHTML = "";
if (!state.usedAnswers.length) {
const empty = D.createElement("span");
empty.className = "krm-empty";
empty.textContent = "Used answers appear here...";
chips.appendChild(empty);
} else {
for (const a of state.usedAnswers) {
const c = D.createElement("span");
const isMatch = dup.matches.some((x) => x.normalized === a.normalized);
c.className =
"krm-chip" +
(isMatch && dup.state === "exact"
? " match-exact"
: isMatch && dup.state === "prefix"
? " match-prefix"
: "");
c.textContent = a.text;
chips.appendChild(c);
}
}
}
ui.fab.textContent = state.enabled ? "M+" : "M-";
ui.fab.dataset.active = String(state.enabled);
positionOverlays(m, tickerShown);
}
function isRoundInputFocused() {
return state.enabled && state.mode === "round" && q(".ds-input") === D.activeElement;
}
function onPointerDown(e) {
if (!state.enabled) return;
if (e.isPrimary === false || (typeof e.button === "number" && e.button !== 0)) return;
const send = closest(e, ".ds-dive-btn:not(:disabled)");
if (send && state.mode === "round") {
const input = q(".ds-input");
if (String(input?.value || "").trim()) {
e.preventDefault();
lastFast = Date.now();
send.click();
state.stats.fastSubmits++;
return;
}
}
if (closest(e, ".ds-dock") && !send) {
const input = q(".ds-input");
if (input && !input.disabled && D.activeElement !== input) {
e.preventDefault();
input.focus?.({ preventScroll: true });
}
return;
}
if (!isRoundInputFocused() || isChatSheetOpen()) return;
const stage = closest(e, ".pf-world,.pf-ring,.ds-stage,.ds-card,.ds-hud,.pf-status");
if (
stage &&
!closest(
e,
'button,a,input,textarea,select,summary,details,label,[role="button"],.pf-chat-sheet,.pf-panel,#krm-ticker,#krm-fab'
)
) {
e.preventDefault();
state.stats.keptKeyboardFocus++;
}
}
function onClickCapture(e) {
if (
lastFast &&
Date.now() - lastFast < 280 &&
e.isTrusted !== false &&
closest(e, ".ds-dive-btn")
) {
e.preventDefault();
e.stopImmediatePropagation?.();
lastFast = 0;
}
}
function bind() {
const vv = W.visualViewport;
const refresh = () => {
if (
state.enabled &&
state.kbOpen &&
state.mode === "round" &&
W.scrollY > 0 &&
D.activeElement?.matches?.(".ds-input")
) {
W.scrollTo?.(0, 0);
}
render();
};
for (const [target, ev] of [
[vv, "resize"],
[vv, "scroll"],
[W, "resize"],
[W, "orientationchange"],
[D, "focusin"],
[D, "focusout"],
[D, "input"],
]) {
if (target?.addEventListener) {
target.addEventListener(ev, refresh);
cleanups.push(() => target.removeEventListener(ev, refresh));
}
}
D.addEventListener?.("pointerdown", onPointerDown, { capture: true, passive: false });
D.addEventListener?.("click", onClickCapture, true);
cleanups.push(
() => D.removeEventListener?.("pointerdown", onPointerDown, true),
() => D.removeEventListener?.("click", onClickCapture, true)
);
const mo = new MutationObserver((records) => {
if (
!records ||
records.some((r) => !isOwnOverlayNode(r.target))
) {
schedule();
}
});
const observeTarget = D.body || q(".pf-root") || D.documentElement;
if (observeTarget) {
mo.observe(observeTarget, {
subtree: true,
childList: true,
characterData: true,
attributes: true,
attributeFilter: ["class", "data-mode", "data-phase", "data-loading"],
});
observers.push(mo);
}
capture();
render();
}
function enable() {
state.enabled = true;
capture();
render();
toast("Mobile Polish Active");
}
function disable() {
state.enabled = false;
render();
}
function toggle() {
state.enabled = !state.enabled;
render();
toast(state.enabled ? "Mobile Polish Active" : "Mobile Polish Off");
}
function setSimulatedKeyboard(px) {
state.simulatedKb = Math.max(0, Number(px) || 0);
render();
}
function resetAnswers() {
state.usedAnswers = [];
render();
}
function destroy() {
if (raf && W.cancelAnimationFrame) W.cancelAnimationFrame(raf);
clearTimeout(toastTimer);
observers.forEach((o) => o.disconnect());
cleanups.forEach((f) => f());
["krm-ticker", "krm-fab", "krm-toast", "krm-style"].forEach((id) =>
D.getElementById(id)?.remove()
);
delete W.__krillionMobileFix;
}
if (CSS_TEXT !== "__KRILLION_CSS__") {
let styleEl = D.getElementById("krm-style");
if (!styleEl) {
styleEl = D.createElement("style");
styleEl.id = "krm-style";
D.head.appendChild(styleEl);
}
styleEl.textContent = CSS_TEXT;
}
bind();
enable();
})();
