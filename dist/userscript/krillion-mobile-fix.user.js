// ==UserScript==
// @name         Krillion Party Mobile Fix
// @namespace    https://satya-sai-datla.github.io/krillion-party-mobile
// @version      2.0.0
// @description  Stops iOS Safari keyboard jumping, accidental focus drops, and tap latency on krillion.io/party without changing any graphics.
// @match        https://krillion.io/party*
// @updateURL    https://satya-sai-datla.github.io/krillion-party-mobile/krillion-mobile-fix.user.js
// @downloadURL  https://satya-sai-datla.github.io/krillion-party-mobile/krillion-mobile-fix.user.js
// @run-at       document-idle
// @grant        none
// ==/UserScript==
(() => {
const W = window;
const D = document;
const CSS_TEXT = "html[data-krm-party=\"true\"],html[data-krm-party=\"true\"] body{overscroll-behavior:none;touch-action:manipulation;}html[data-krm-party=\"true\"][data-krm-round=\"true\"],html[data-krm-party=\"true\"][data-krm-round=\"true\"] body{overflow:hidden !important;height:100% !important;}html[data-krm-party=\"true\"] .pf-root,html[data-krm-party=\"true\"] .pf-root button,html[data-krm-party=\"true\"] .pf-root a,html[data-krm-party=\"true\"] .ds-dock,html[data-krm-party=\"true\"] .ds-input,html[data-krm-party=\"true\"] .ds-dive-btn{touch-action:manipulation;-webkit-tap-highlight-color:transparent;}html[data-krm-party=\"true\"] .ds-hud,html[data-krm-party=\"true\"] .pf-status,html[data-krm-party=\"true\"] .ds-dock{contain:layout style;}html[data-krm-party=\"true\"][data-krm-kb=\"open\"] .pf-root .ds-dock{padding-bottom:10px !important;}@media (pointer:coarse){html[data-krm-party=\"true\"] .pf-root .ds-input,html[data-krm-party=\"true\"] .pf-chat-in input{font-size:max(16px,1em);}}";
if (W.__krillionMobilePolish) return;
const q = (s, r = D) => r?.querySelector?.(s) || null;
const INTERACTIVE_SEL =
'button,a,input,textarea,select,summary,details,label,[role="button"],.pf-chat-sheet,.pf-panel,.pf-rules-panel';
const STAGE_BG_SEL = ".pf-world,.pf-ring,.ds-stage,.ds-card,.ds-hud,.pf-status";
const SCROLLABLE_SEL =
".pf-chat-list,.pf-rules-panel,.pf-round-end,.ds-done,.pf-rooms,.pf-chat-players,.pf-chat-actions";
const state = {
mode: "door",
kbOpen: false,
scrollClamps: 0,
keptKeyboardFocus: 0,
fastSubmits: 0,
};
let lastFast = 0;
let clampRaf = 0;
let settleTimer = 0;
let observer = null;
const cleanups = [];
function closest(e, sel) {
const t = e?.target;
return t && typeof t.closest === "function" ? t.closest(sel) : null;
}
function isChatOpen() {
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
function currentMode() {
return q(".ds-root.pf-root")?.dataset?.mode || "door";
}
function isKeyboardOpen() {
const vv = W.visualViewport;
const ih = W.innerHeight || 0;
const vh = vv?.height || ih;
return ih - vh > 100;
}
function syncAttributes() {
const root = D.documentElement;
const pfRoot = q(".ds-root.pf-root");
state.mode = currentMode();
state.kbOpen = isKeyboardOpen();
root.dataset.krmParty = pfRoot ? "true" : "false";
root.dataset.krmRound = state.mode === "round" ? "true" : "false";
root.dataset.krmKb = state.kbOpen ? "open" : "closed";
}
function clampScrollNow() {
if (state.mode !== "round" || isChatOpen()) return;
const vvTop = W.visualViewport?.offsetTop || 0;
const sy = W.scrollY || D.documentElement.scrollTop || 0;
if (sy > 0 || vvTop > 0) {
W.scrollTo?.(0, 0);
if (D.documentElement) D.documentElement.scrollTop = 0;
if (D.body) D.body.scrollTop = 0;
state.scrollClamps++;
}
const layout = q(".kr-ad-layout[data-visual-viewport]");
if (layout && (W.scrollY || 0) === 0 && (W.visualViewport?.offsetTop || 0) === 0) {
if (layout.style.getPropertyValue("--kr-viewport-top") !== "0px") {
layout.style.setProperty("--kr-viewport-top", "0px");
}
}
}
function scheduleClamp() {
syncAttributes();
clampScrollNow();
if (!clampRaf && typeof W.requestAnimationFrame === "function") {
let ran = false;
const id = W.requestAnimationFrame(() => {
ran = true;
clampRaf = 0;
syncAttributes();
clampScrollNow();
});
if (!ran) clampRaf = id;
}
}
function onFocusIn(e) {
syncAttributes();
const target = e?.target;
if (target && typeof target.matches === "function" && target.matches(".ds-input")) {
scheduleClamp();
clearTimeout(settleTimer);
settleTimer = setTimeout(scheduleClamp, 120);
}
}
function onPointerDown(e) {
if (e.isPrimary === false || (typeof e.button === "number" && e.button !== 0)) return;
syncAttributes();
if (state.mode !== "round") return;
const send = closest(e, ".ds-dive-btn:not(:disabled)");
if (send) {
const input = q(".ds-input");
if (String(input?.value || "").trim()) {
e.preventDefault();
lastFast = Date.now();
send.click();
state.fastSubmits++;
return;
}
}
const input = q(".ds-input");
if (closest(e, ".ds-dock") && !send && input && !input.disabled) {
if (D.activeElement !== input) {
e.preventDefault();
input.focus?.({ preventScroll: true });
scheduleClamp();
}
return;
}
if (input && D.activeElement === input && !isChatOpen()) {
if (closest(e, STAGE_BG_SEL) && !closest(e, INTERACTIVE_SEL)) {
e.preventDefault();
state.keptKeyboardFocus++;
}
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
function onTouchMove(e) {
if (state.mode !== "round" || isChatOpen()) return;
if (e.touches && e.touches.length > 1) return;
if (closest(e, SCROLLABLE_SEL)) return;
e.preventDefault();
}
function bind() {
const vv = W.visualViewport;
const onViewport = () => scheduleClamp();
const listeners = [
[vv, "resize", onViewport],
[vv, "scroll", onViewport],
[W, "resize", onViewport],
[W, "scroll", onViewport],
[W, "orientationchange", onViewport],
[D, "focusin", onFocusIn],
[D, "focusout", onViewport],
];
for (const [target, ev, fn] of listeners) {
if (target?.addEventListener) {
target.addEventListener(ev, fn, { passive: true });
cleanups.push(() => target.removeEventListener(ev, fn));
}
}
D.addEventListener?.("pointerdown", onPointerDown, { capture: true, passive: false });
D.addEventListener?.("click", onClickCapture, true);
D.addEventListener?.("touchmove", onTouchMove, { passive: false });
cleanups.push(
() => D.removeEventListener?.("pointerdown", onPointerDown, true),
() => D.removeEventListener?.("click", onClickCapture, true),
() => D.removeEventListener?.("touchmove", onTouchMove)
);
if (typeof W.MutationObserver === "function" && (D.body || D.documentElement)) {
observer = new W.MutationObserver(() => syncAttributes());
observer.observe(D.body || D.documentElement, {
subtree: true,
childList: true,
attributes: true,
attributeFilter: ["data-mode", "data-phase"],
});
}
syncAttributes();
}
function destroy() {
if (clampRaf && W.cancelAnimationFrame) W.cancelAnimationFrame(clampRaf);
clearTimeout(settleTimer);
observer?.disconnect();
cleanups.forEach((fn) => fn());
D.getElementById("krm-style")?.remove();
delete D.documentElement.dataset.krmParty;
delete D.documentElement.dataset.krmRound;
delete D.documentElement.dataset.krmKb;
delete W.__krillionMobilePolish;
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
W.__krillionMobilePolish = {
getState: () => ({ ...state }),
clampScrollNow,
syncAttributes,
destroy,
};
bind();
})();
