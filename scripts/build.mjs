import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const pkg = JSON.parse(fs.readFileSync(path.join(root, "package.json"), "utf8"));
const base = (process.env.BASE_URL || pkg.homepage).replace(/\/+$/, "");

const out = path.join(root, "docs");
const dist = path.join(root, "dist/userscript");
fs.mkdirSync(out, { recursive: true });
fs.mkdirSync(dist, { recursive: true });

const minCss = (s) =>
  s
    .replace(/\/\*[\s\S]*?\*\//g, "")
    .replace(/\s+/g, " ")
    .replace(/\s*([{}:;,>])\s*/g, "$1")
    .trim();

const compactJs = (s) =>
  s
    .replace(/^\s*\/\/.*$/gm, "")
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean)
    .join("\n");

const css = minCss(fs.readFileSync(path.join(root, "src/patch.css"), "utf8"));
const js = compactJs(
  fs
    .readFileSync(path.join(root, "src/patch.js"), "utf8")
    .replace('"__KRILLION_CSS__"', JSON.stringify(css))
);

const meta = [
  "// ==UserScript==",
  "// @name         Krillion Party Mobile Polish",
  `// @namespace    ${base}`,
  `// @version      ${pkg.version}`,
  "// @description  Lower mobile latency and higher visibility for krillion.io/party without changing default graphics.",
  "// @match        https://krillion.io/party*",
  `// @updateURL    ${base}/krillion-mobile-fix.user.js`,
  `// @downloadURL  ${base}/krillion-mobile-fix.user.js`,
  "// @run-at       document-idle",
  "// @grant        none",
  "// ==/UserScript==",
  "",
].join("\n");

const userScript = meta + js + "\n";

fs.writeFileSync(path.join(out, "krillion-mobile-fix.js"), js + "\n");
fs.writeFileSync(path.join(out, "krillion-mobile-fix.user.js"), userScript);
fs.writeFileSync(path.join(dist, "krillion-mobile-fix.user.js"), userScript);

const loader = `javascript:(()=>{const s=document.createElement('script');s.src=${JSON.stringify(
  `${base}/krillion-mobile-fix.js`
)}+'?t='+Date.now();document.body.appendChild(s)})()`;

// Safely URI-encode inline bookmarklet so newlines/comments never break browser bookmark execution
const inlineExec = `javascript:void(Function(decodeURIComponent(${JSON.stringify(
  encodeURIComponent(js)
)}))())`;

fs.writeFileSync(path.join(out, "bookmarklet-loader.txt"), loader);
fs.writeFileSync(path.join(out, "bookmarklet-inline.txt"), inlineExec);

const sizeKb = `${(Buffer.byteLength(js) / 1024).toFixed(1)} KB`;
const tpl = path.join(root, "src/index.template.html");
if (fs.existsSync(tpl)) {
  let html = fs.readFileSync(tpl, "utf8");
  const esc = loader.replace(/&/g, "&amp;").replace(/"/g, "&quot;");
  const replacements = {
    VERSION: pkg.version,
    BASE_URL: base,
    BOOKMARKLET_LOADER: esc,
    BOOKMARKLET_LOADER_JS: JSON.stringify(loader),
    BOOKMARKLET_INLINE_JS: JSON.stringify(inlineExec),
    BUNDLE_SIZE_KB: sizeKb,
  };
  for (const [k, v] of Object.entries(replacements)) {
    html = html.replaceAll(`{{${k}}}`, v);
  }
  fs.writeFileSync(path.join(out, "index.html"), html);
} else {
  console.warn("Warning: src/index.template.html not found; skipping docs/index.html");
}

console.log(`Built ${sizeKb} (v${pkg.version}, base=${base})`);
