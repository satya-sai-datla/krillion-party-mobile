import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import vm from "node:vm";

const root = path.resolve(import.meta.dirname, "..");

class FakeEl {
  constructor(tag = "div") {
    this.tagName = tag.toUpperCase();
    this.id = "";
    this.className = "";
    this.dataset = {};
    this.attrs = {};
    this.styleMap = new Map();
    this.style = {
      setProperty: (k, v) => this.styleMap.set(k, v),
      getPropertyValue: (k) => this.styleMap.get(k) || "",
    };
    this.children = [];
    this.parentElement = null;
    this.value = "";
    this.disabled = false;
    this.scrollTop = 0;
  }
  setAttribute(k, v) {
    this.attrs[k] = String(v);
    if (k.startsWith("data-")) {
      const prop = k.slice(5).replace(/-([a-z])/g, (_, c) => c.toUpperCase());
      this.dataset[prop] = String(v);
    }
  }
  getAttribute(k) {
    return Object.prototype.hasOwnProperty.call(this.attrs, k) ? this.attrs[k] : null;
  }
  hasAttribute(k) {
    return Object.prototype.hasOwnProperty.call(this.attrs, k);
  }
  appendChild(x) {
    this.children.push(x);
    x.parentElement = this;
    return x;
  }
  remove() {
    if (!this.parentElement) return;
    const i = this.parentElement.children.indexOf(this);
    if (i >= 0) this.parentElement.children.splice(i, 1);
    this.parentElement = null;
  }
  matches(selector) {
    return selector
      .split(",")
      .map((s) => s.trim())
      .some((part) => {
        if (!part) return false;
        let s = part;
        if (s.includes(":not(:disabled)")) {
          if (this.disabled) return false;
          s = s.replace(":not(:disabled)", "");
        }
        const attrMatch = s.match(/^([^\[]+)\[([^\]]+)\]$/);
        if (attrMatch) {
          const [, base, attr] = attrMatch;
          if (!this.hasAttribute(attr)) return false;
          s = base;
        }
        if (s === '[role="button"]') return this.attrs.role === "button";
        if (s.startsWith("#")) return this.id === s.slice(1);
        if (s.startsWith(".")) {
          const classes = s.split(".").filter(Boolean);
          const own = this.className.split(/\s+/).filter(Boolean);
          return classes.every((c) => own.includes(c));
        }
        return this.tagName.toLowerCase() === s.toLowerCase();
      });
  }
  closest(selector) {
    let cur = this;
    while (cur) {
      if (cur.matches(selector)) return cur;
      cur = cur.parentElement;
    }
    return null;
  }
  _walk(out = []) {
    for (const c of this.children) {
      out.push(c);
      c._walk(out);
    }
    return out;
  }
  querySelector(selector) {
    return this._walk().find((el) => el.matches(selector)) || null;
  }
}

function createContext() {
  const html = new FakeEl("html");
  const head = new FakeEl("head");
  const body = new FakeEl("body");
  html.appendChild(head);
  html.appendChild(body);
  const docListeners = {};
  const winListeners = {};
  const vvListeners = {};
  const scrollCalls = [];

  const dispatchFrom = (map, ev, obj = {}) => {
    const e = {
      isPrimary: true,
      button: 0,
      isTrusted: true,
      defaultPrevented: false,
      stopped: false,
      preventDefault() {
        this.defaultPrevented = true;
      },
      stopImmediatePropagation() {
        this.stopped = true;
      },
      ...obj,
    };
    for (const fn of map[ev] || []) {
      fn(e);
      if (e.stopped) break;
    }
    return e;
  };

  const doc = {
    body,
    head,
    documentElement: html,
    activeElement: null,
    createElement: (tag) => new FakeEl(tag),
    getElementById: (id) => html._walk().find((el) => el.id === id) || null,
    querySelector: (sel) => html.querySelector(sel),
    addEventListener: (ev, fn) => (docListeners[ev] ??= []).push(fn),
    removeEventListener: (ev, fn) => {
      if (docListeners[ev]) docListeners[ev] = docListeners[ev].filter((f) => f !== fn);
    },
    dispatch: (ev, obj) => dispatchFrom(docListeners, ev, obj),
  };

  const vv = {
    height: 844,
    offsetTop: 0,
    addEventListener: (ev, fn) => (vvListeners[ev] ??= []).push(fn),
    removeEventListener: (ev, fn) => {
      if (vvListeners[ev]) vvListeners[ev] = vvListeners[ev].filter((f) => f !== fn);
    },
    dispatch: (ev, obj) => dispatchFrom(vvListeners, ev, obj),
  };

  const W = {
    document: doc,
    innerHeight: 844,
    scrollY: 0,
    scrollTo: (x, y) => {
      scrollCalls.push([x, y]);
      W.scrollY = y;
    },
    visualViewport: vv,
    addEventListener: (ev, fn) => (winListeners[ev] ??= []).push(fn),
    removeEventListener: (ev, fn) => {
      if (winListeners[ev]) winListeners[ev] = winListeners[ev].filter((f) => f !== fn);
    },
    requestAnimationFrame: (fn) => {
      fn();
      return 1;
    },
    cancelAnimationFrame: () => {},
    setTimeout,
    clearTimeout,
    MutationObserver: class {
      observe() {}
      disconnect() {}
    },
  };
  W.window = W;

  return {
    W,
    doc,
    body,
    head,
    html,
    vv,
    scrollCalls,
    run: (code) => vm.runInNewContext(code, W),
  };
}

function mountRound(body) {
  const layout = new FakeEl("div");
  layout.className = "kr-ad-layout";
  layout.setAttribute("data-visual-viewport", "");
  layout.style.setProperty("--kr-viewport-top", "140px");

  const pfRoot = new FakeEl("div");
  pfRoot.className = "ds-root pf-root";
  pfRoot.dataset.mode = "round";

  const stage = new FakeEl("div");
  stage.className = "ds-stage";
  const ring = new FakeEl("div");
  ring.className = "pf-ring";
  const chatBtn = new FakeEl("button");
  chatBtn.className = "pf-chat-btn";
  const chatList = new FakeEl("div");
  chatList.className = "pf-chat-list";
  stage.appendChild(ring);
  stage.appendChild(chatBtn);
  stage.appendChild(chatList);

  const dock = new FakeEl("div");
  dock.className = "ds-dock hot";
  const input = new FakeEl("input");
  input.className = "ds-input";
  let focused = 0;
  input.focus = () => {
    focused++;
  };
  const send = new FakeEl("button");
  send.className = "ds-dive-btn";
  let sendClicks = 0;
  send.click = () => {
    sendClicks++;
  };
  dock.appendChild(input);
  dock.appendChild(send);

  pfRoot.appendChild(stage);
  pfRoot.appendChild(dock);
  layout.appendChild(pfRoot);
  body.appendChild(layout);

  return {
    layout,
    pfRoot,
    ring,
    chatBtn,
    chatList,
    dock,
    input,
    send,
    getSendClicks: () => sendClicks,
    getFocused: () => focused,
  };
}

test("build outputs one single userscript and clean 1-button download page with zero simulator bloat", () => {
  execFileSync(process.execPath, ["scripts/build.mjs"], { cwd: root, stdio: "pipe" });
  const userPath = path.join(root, "docs/krillion-mobile-fix.user.js");
  const distPath = path.join(root, "dist/userscript/krillion-mobile-fix.user.js");
  const indexPath = path.join(root, "docs/index.html");

  assert.ok(fs.existsSync(userPath));
  assert.ok(fs.existsSync(distPath));
  assert.ok(fs.existsSync(indexPath));
  assert.equal(fs.existsSync(path.join(root, "docs/simulator.html")), false);
  assert.equal(fs.existsSync(path.join(root, "docs/bookmarklet-loader.txt")), false);

  const user = fs.readFileSync(userPath, "utf8");
  assert.ok(Buffer.byteLength(user) < 10 * 1024, "userscript should stay tiny (<10 KB)");
  assert.match(user, /==UserScript==/);
  assert.match(user, /https:\/\/krillion\.io\/party\*/);
  assert.match(user, /@updateURL/);
  new Function(user.replace(/^\/\/.*$/gm, ""));

  const html = fs.readFileSync(indexPath, "utf8");
  assert.doesNotMatch(html, /\{\{[A-Z0-9_]+\}\}/);
  assert.match(html, /krillion-mobile-fix\.user\.js/);
});

test("injects ZERO visible DOM elements into document.body (zero graphics changes)", () => {
  const { body, head, run } = createContext();
  mountRound(body);
  const beforeBodyCount = body.children.length;

  run(fs.readFileSync(path.join(root, "docs/krillion-mobile-fix.user.js"), "utf8"));
  assert.equal(body.children.length, beforeBodyCount, "must not inject any UI overlays into body");
  assert.ok(head.querySelector("#krm-style"), "style tag mounted in head");
});

test("clamps iOS Safari keyboard scroll jump and pins --kr-viewport-top to 0px", () => {
  const { W, doc, body, html, vv, scrollCalls, run } = createContext();
  const room = mountRound(body);
  run(fs.readFileSync(path.join(root, "docs/krillion-mobile-fix.user.js"), "utf8"));

  // Simulate iOS keyboard sliding up and yanking the page scroll down
  vv.height = 520;
  vv.offsetTop = 140;
  W.scrollY = 140;
  doc.dispatch("focusin", { target: room.input });

  assert.equal(html.dataset.krmKb, "open");
  assert.equal(W.scrollY, 0);
  assert.ok(scrollCalls.length >= 1);

  // Once offsetTop settles to 0, --kr-viewport-top is pinned cleanly to 0px
  vv.offsetTop = 0;
  vv.dispatch("scroll");
  assert.equal(room.layout.style.getPropertyValue("--kr-viewport-top"), "0px");
});

test("blocks non-scrollable touchmove rubber-band while allowing scrollable panels", () => {
  const { doc, body, run } = createContext();
  const room = mountRound(body);
  run(fs.readFileSync(path.join(root, "docs/krillion-mobile-fix.user.js"), "utf8"));

  const stageDrag = doc.dispatch("touchmove", { target: room.ring, touches: [{}] });
  assert.equal(stageDrag.defaultPrevented, true);

  const chatScroll = doc.dispatch("touchmove", { target: room.chatList, touches: [{}] });
  assert.equal(chatScroll.defaultPrevented, false);
});

test("keeps keyboard focused on stage brush, allows buttons, and fast-submits SEND without double-submit", () => {
  const { W, doc, body, run } = createContext();
  const room = mountRound(body);
  run(fs.readFileSync(path.join(root, "docs/krillion-mobile-fix.user.js"), "utf8"));

  // Stage brush keeps focus
  doc.activeElement = room.input;
  const brush = doc.dispatch("pointerdown", { target: room.ring });
  assert.equal(brush.defaultPrevented, true);
  assert.equal(W.__krillionMobilePolish.getState().keptKeyboardFocus, 1);

  // Real button works normally
  const btnTap = doc.dispatch("pointerdown", { target: room.chatBtn });
  assert.equal(btnTap.defaultPrevented, false);

  // Fast-submit fires on pointerdown and suppresses only trailing SEND click
  room.input.value = "Octopus";
  const sendDown = doc.dispatch("pointerdown", { target: room.send });
  assert.equal(sendDown.defaultPrevented, true);
  assert.equal(room.getSendClicks(), 1);

  const trailingSendClick = doc.dispatch("click", { target: room.send, isTrusted: true });
  assert.equal(trailingSendClick.defaultPrevented, true);
  assert.equal(trailingSendClick.stopped, true);
});
