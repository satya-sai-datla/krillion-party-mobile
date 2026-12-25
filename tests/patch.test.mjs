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
    this.nodeType = 1;
    this._id = "";
    this.className = "";
    this.dataset = {};
    this.attrs = {};
    this.style = {
      setProperty: (k, v) => {
        this.style[k] = v;
      },
    };
    this.children = [];
    this.parentElement = null;
    this.textContent = "";
    this.value = "";
    this.disabled = false;
    this.offsetHeight = 32;
    this._rect = { left: 10, top: 700, right: 380, bottom: 766, width: 370, height: 66 };
    this.listeners = {};
    this.classList = {
      add: (...cls) => {
        const set = new Set(this.className.split(/\s+/).filter(Boolean));
        cls.forEach((c) => set.add(c));
        this.className = [...set].join(" ");
      },
      remove: (...cls) => {
        const set = new Set(this.className.split(/\s+/).filter(Boolean));
        cls.forEach((c) => set.delete(c));
        this.className = [...set].join(" ");
      },
      toggle: (c, force) => {
        const has = this.className.split(/\s+/).includes(c);
        const next = force === undefined ? !has : !!force;
        if (next) this.classList.add(c);
        else this.classList.remove(c);
        return next;
      },
      contains: (c) => this.className.split(/\s+/).includes(c),
    };
  }
  get id() {
    return this._id;
  }
  set id(v) {
    this._id = v;
  }
  set innerHTML(html) {
    this._innerHTML = html;
    this.children = [];
    if (html.includes("krm-expand")) {
      const head = new FakeEl("div");
      head.className = "krm-head";
      const count = new FakeEl("span");
      count.className = "krm-count";
      const badge = new FakeEl("span");
      badge.className = "krm-badge";
      const exp = new FakeEl("button");
      exp.className = "krm-expand";
      head.appendChild(count);
      head.appendChild(badge);
      head.appendChild(exp);
      const chips = new FakeEl("div");
      chips.className = "krm-chips";
      this.appendChild(head);
      this.appendChild(chips);
    }
  }
  get innerHTML() {
    return this._innerHTML || "";
  }
  setAttribute(k, v) {
    this.attrs[k] = String(v);
    if (k.startsWith("data-")) {
      const prop = k.slice(5).replace(/-([a-z])/g, (_, c) => c.toUpperCase());
      this.dataset[prop] = String(v);
    }
  }
  removeAttribute(k) {
    delete this.attrs[k];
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
  addEventListener(ev, fn) {
    (this.listeners[ev] ??= []).push(fn);
  }
  removeEventListener(ev, fn) {
    if (!this.listeners[ev]) return;
    this.listeners[ev] = this.listeners[ev].filter((f) => f !== fn);
  }
  dispatch(ev, eventObj = {}) {
    const e = {
      target: this,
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
      ...eventObj,
    };
    for (const fn of this.listeners[ev] || []) {
      fn(e);
      if (e.stopped) break;
    }
    return e;
  }
  getBoundingClientRect() {
    return { ...this._rect };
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
  querySelectorAll(selector) {
    const all = this._walk();
    const parts = selector.split(",").map((s) => s.trim());
    return all.filter((el) =>
      parts.some((p) => {
        if (p.includes(" ")) {
          const [anc, desc] = p.split(/\s+/);
          return el.matches(desc) && !!el.parentElement?.closest(anc);
        }
        return el.matches(p);
      })
    );
  }
  querySelector(selector) {
    return this.querySelectorAll(selector)[0] || null;
  }
}

function createContext() {
  const html = new FakeEl("html");
  const head = new FakeEl("head");
  const body = new FakeEl("body");
  html.appendChild(head);
  html.appendChild(body);
  const docListeners = {};
  const moInstances = [];

  const doc = {
    body,
    head,
    documentElement: html,
    activeElement: null,
    createElement: (tag) => new FakeEl(tag),
    getElementById: (id) => html._walk().find((el) => el.id === id) || null,
    querySelector: (sel) => html.querySelector(sel),
    querySelectorAll: (sel) => html.querySelectorAll(sel),
    addEventListener: (ev, fn) => (docListeners[ev] ??= []).push(fn),
    removeEventListener: (ev, fn) => {
      if (docListeners[ev]) docListeners[ev] = docListeners[ev].filter((f) => f !== fn);
    },
    dispatch: (ev, eventObj = {}) => {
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
        ...eventObj,
      };
      for (const fn of docListeners[ev] || []) {
        fn(e);
        if (e.stopped) break;
      }
      return e;
    },
  };

  const vv = { height: 700, offsetTop: 0, addEventListener() {}, removeEventListener() {} };
  let scrollCalls = 0;

  const W = {
    document: doc,
    innerHeight: 844,
    scrollY: 0,
    scrollTo: () => scrollCalls++,
    PointerEvent: function PointerEvent() {},
    visualViewport: vv,
    requestAnimationFrame: (fn) => {
      fn();
      return 1;
    },
    cancelAnimationFrame: () => {},
    setTimeout,
    clearTimeout,
    MutationObserver: class {
      constructor(cb) {
        this.cb = cb;
        this.target = null;
        moInstances.push(this);
      }
      observe(target) {
        this.target = target;
      }
      disconnect() {
        this.target = null;
      }
      trigger(records) {
        this.cb(records);
      }
    },
    __krillionMobileFix: undefined,
  };
  W.window = W;

  return {
    W,
    doc,
    body,
    html,
    moInstances,
    getScrollCalls: () => scrollCalls,
    run: (code) => vm.runInNewContext(code, W),
  };
}

function mountPartyRound(body) {
  const pfRoot = new FakeEl("div");
  pfRoot.className = "ds-root pf-root";
  pfRoot.dataset.mode = "round";
  pfRoot.dataset.phase = "answering";
  pfRoot._rect = { left: 0, top: 0, right: 390, bottom: 844, width: 390, height: 844 };

  const stage = new FakeEl("div");
  stage.className = "ds-stage";
  const world = new FakeEl("div");
  world.className = "pf-world";
  const ring = new FakeEl("div");
  ring.className = "pf-ring";

  const mySeat = new FakeEl("div");
  mySeat.className = "pf-seat me hold";
  const myName = new FakeEl("b");
  myName.className = "pf-name";
  myName.textContent = "You";
  const mySay = new FakeEl("div");
  mySay.className = "pf-say ds-chip ds-px";
  mySeat.appendChild(myName);
  mySeat.appendChild(mySay);

  const botSeat = new FakeEl("div");
  botSeat.className = "pf-seat";
  const botName = new FakeEl("b");
  botName.className = "pf-name";
  botName.textContent = "Maya";
  const botSay = new FakeEl("div");
  botSay.className = "pf-say ds-chip ds-px";
  botSeat.appendChild(botName);
  botSeat.appendChild(botSay);

  ring.appendChild(mySeat);
  ring.appendChild(botSeat);
  world.appendChild(ring);
  stage.appendChild(world);

  const card = new FakeEl("div");
  card.className = "ds-card ds-px";
  const rnd = new FakeEl("div");
  rnd.className = "rnd";
  rnd.textContent = "CATEGORY 1";
  const prompt = new FakeEl("div");
  prompt.className = "prompt";
  prompt.textContent = "SEA CREATURES";
  card.appendChild(rnd);
  card.appendChild(prompt);
  stage.appendChild(card);

  const chatBtn = new FakeEl("button");
  chatBtn.className = "pf-chat-btn";
  stage.appendChild(chatBtn);

  const status = new FakeEl("div");
  status.className = "pf-status";
  status.textContent = "YOUR TURN";

  const dock = new FakeEl("div");
  dock.className = "ds-dock hot";
  dock._rect = { left: 10, top: 760, right: 380, bottom: 826, width: 370, height: 66 };
  const input = new FakeEl("input");
  input.className = "ds-input";
  input.focus = () => {};
  const sendBtn = new FakeEl("button");
  sendBtn.className = "ds-dive-btn";
  let sendClicks = 0;
  sendBtn.click = () => {
    sendClicks++;
  };
  dock.appendChild(input);
  dock.appendChild(sendBtn);

  pfRoot.appendChild(stage);
  pfRoot.appendChild(status);
  pfRoot.appendChild(dock);
  body.appendChild(pfRoot);

  return {
    pfRoot,
    stage,
    ring,
    card,
    prompt,
    chatBtn,
    status,
    dock,
    input,
    sendBtn,
    mySeat,
    mySay,
    botSeat,
    botSay,
    getSendClicks: () => sendClicks,
  };
}

test("build creates valid distribution artifacts with zero unreplaced placeholders", () => {
  execFileSync(process.execPath, ["scripts/build.mjs"], { cwd: root, stdio: "pipe" });
  for (const f of [
    "docs/krillion-mobile-fix.js",
    "docs/krillion-mobile-fix.user.js",
    "dist/userscript/krillion-mobile-fix.user.js",
    "docs/bookmarklet-loader.txt",
    "docs/bookmarklet-inline.txt",
    "docs/index.html",
  ]) {
    assert.ok(fs.statSync(path.join(root, f)).size > 0, f);
  }
  const js = fs.readFileSync(path.join(root, "docs/krillion-mobile-fix.js"), "utf8");
  assert.ok(Buffer.byteLength(js) < 18 * 1024, `bundle too large: ${Buffer.byteLength(js)}`);
  new Function(js);

  const user = fs.readFileSync(path.join(root, "docs/krillion-mobile-fix.user.js"), "utf8");
  for (const x of ["==UserScript==", "https://krillion.io/party*", "@updateURL", "@downloadURL", "@grant"]) {
    assert.ok(user.includes(x), `missing ${x}`);
  }

  for (const f of ["docs/bookmarklet-loader.txt", "docs/bookmarklet-inline.txt"]) {
    assert.match(fs.readFileSync(path.join(root, f), "utf8"), /^javascript:/);
  }

  const indexHtml = fs.readFileSync(path.join(root, "docs/index.html"), "utf8");
  assert.doesNotMatch(indexHtml, /\{\{[A-Z0-9_]+\}\}/, "unreplaced template placeholder in docs/index.html");
});

test("pure helpers cover viewport, dedupe, and exact/prefix/none duplicate radar", () => {
  const { W, run } = createContext();
  run(fs.readFileSync(path.join(root, "src/patch.js"), "utf8"));
  const h = W.__krillionMobileFix._helpers;
  assert.equal(h.normalizeAnswer("  Hello   WORLD "), "hello world");
  assert.deepEqual(
    { ...h.computeViewportMetrics({ innerHeight: 800, visualViewport: { height: 500, offsetTop: 12 } }, 0) },
    { vvTop: 12, vvHeight: 500, kbHeight: 300, kbOpen: true }
  );
  assert.equal(h.computeViewportMetrics({ innerHeight: 800, visualViewport: { height: 700, offsetTop: 0 } }, 400).vvHeight, 400);
  assert.deepEqual(
    [...h.dedupeAnswerList([{ text: "A" }, { text: "a" }, { text: " B " }]).map((x) => x.normalized)],
    ["a", "b"]
  );
  const list = [{ text: "Blue Sky" }, { text: "Banana" }];
  assert.equal(h.detectDuplicate(" blue sky ", list).state, "exact");
  assert.equal(h.detectDuplicate("blu", list).state, "prefix");
  assert.equal(h.detectDuplicate("xy", list).state, "none");
});

test("v2 preserves production graphics and viewport ownership", () => {
  const css = fs.readFileSync(path.join(root, "src/patch.css"), "utf8");
  const js = fs.readFileSync(path.join(root, "src/patch.js"), "utf8");
  assert.doesNotMatch(js, /krm-topbar/);
  assert.doesNotMatch(css, /\.ds-card[^}]*opacity\s*:\s*0/);
  assert.doesNotMatch(css, /\.pf-status[^}]*opacity\s*:\s*0/);
  assert.doesNotMatch(css, /\.kr-ad-layout[^}]*position\s*:\s*fixed/);
  assert.doesNotMatch(js, /\.kr-ad-layout/);
});

test("behavioral fast-submit fires on pointerdown and suppresses only trailing SEND click", () => {
  const { W, doc, body, run } = createContext();
  const room = mountPartyRound(body);
  run(fs.readFileSync(path.join(root, "src/patch.js"), "utf8"));

  room.input.value = "Octopus";
  const pd = doc.dispatch("pointerdown", { target: room.sendBtn });
  assert.equal(pd.defaultPrevented, true);
  assert.equal(room.getSendClicks(), 1);
  assert.equal(W.__krillionMobileFix.getState().stats.fastSubmits, 1);

  // Trailing trusted browser click on SEND must be suppressed
  const trailingSendClick = doc.dispatch("click", { target: room.sendBtn, isTrusted: true });
  assert.equal(trailingSendClick.defaultPrevented, true);
  assert.equal(trailingSendClick.stopped, true);

  // A click on an unrelated button (e.g. chat button) must NOT be suppressed
  room.input.value = "Manta Ray";
  doc.dispatch("pointerdown", { target: room.sendBtn });
  const chatClick = doc.dispatch("click", { target: room.chatBtn, isTrusted: true });
  assert.equal(chatClick.defaultPrevented, false);
  assert.equal(chatClick.stopped, false);
});

test("behavioral keyboard retention keeps focus on stage brush but allows real buttons", () => {
  const { W, doc, body, run } = createContext();
  const room = mountPartyRound(body);
  run(fs.readFileSync(path.join(root, "src/patch.js"), "utf8"));

  doc.activeElement = room.input;
  const stageTap = doc.dispatch("pointerdown", { target: room.ring });
  assert.equal(stageTap.defaultPrevented, true);
  assert.equal(W.__krillionMobileFix.getState().stats.keptKeyboardFocus, 1);

  const btnTap = doc.dispatch("pointerdown", { target: room.chatBtn });
  assert.equal(btnTap.defaultPrevented, false);
  assert.equal(W.__krillionMobileFix.getState().stats.keptKeyboardFocus, 1);
});

test("guardTap toggles once on pointerdown + mousedown without double-toggling", () => {
  const { W, doc, body, run } = createContext();
  mountPartyRound(body);
  run(fs.readFileSync(path.join(root, "src/patch.js"), "utf8"));

  const fab = doc.getElementById("krm-fab");
  assert.equal(W.__krillionMobileFix.getState().enabled, true);
  fab.dispatch("pointerdown");
  fab.dispatch("mousedown");
  assert.equal(W.__krillionMobileFix.getState().enabled, false);
});

test("SPA navigation from door to round captures answers, resets on new category, and gates overlays", () => {
  const { W, doc, body, html, moInstances, run } = createContext();
  run(fs.readFileSync(path.join(root, "src/patch.js"), "utf8"));
  assert.equal(W.__krillionMobileFix.getState().mode, "door");
  assert.equal(html.dataset.krmTickerVisible, "false");

  // Simulate Next.js SPA mount of /party/KRLP round DOM after script already loaded
  const room = mountPartyRound(body);
  room.botSay.className = "pf-say ds-chip ds-px on ok";
  room.botSay.textContent = "Octopus";
  moInstances[0].trigger([{ target: room.botSay }]);

  const st = W.__krillionMobileFix.getState();
  assert.equal(st.mode, "round");
  assert.equal(st.usedAnswers.length, 1);
  assert.equal(st.usedAnswers[0].text, "Octopus");
  assert.equal(html.dataset.krmTickerVisible, "true");

  // Ticker must sit cleanly above dock (top <= dock.top - 32)
  const ticker = doc.getElementById("krm-ticker");
  assert.ok(parseInt(ticker.style.top, 10) <= room.dock._rect.top - 32);

  // Opening chat sheet hides ticker immediately
  const chatSheet = new FakeEl("div");
  chatSheet.className = "pf-chat-sheet";
  room.pfRoot.appendChild(chatSheet);
  moInstances[0].trigger([{ target: room.pfRoot }]);
  assert.equal(html.dataset.krmTickerVisible, "false");

  // Closing chat sheet restores ticker; category change resets answers
  chatSheet.remove();
  room.prompt.textContent = "PIZZA TOPPINGS";
  room.botSay.className = "pf-say ds-chip ds-px";
  room.botSay.textContent = "";
  moInstances[0].trigger([{ target: room.prompt }]);
  assert.equal(html.dataset.krmTickerVisible, "true");
  assert.equal(W.__krillionMobileFix.getState().usedAnswers.length, 0);
});

test("double execution is idempotent without duplicating overlay nodes", () => {
  const { W, body, run } = createContext();
  const code = fs.readFileSync(path.join(root, "docs/krillion-mobile-fix.js"), "utf8");
  run(code);
  const count1 = body.children.length;
  W.__krillionMobileFix.setSimulatedKeyboard(300);
  assert.equal(W.__krillionMobileFix.getState().kbOpen, true);
  run(code);
  assert.equal(body.children.length, count1);
});
