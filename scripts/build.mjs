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
  "// @name         Krillion Party Mobile Fix",
  `// @namespace    ${base}`,
  `// @version      ${pkg.version}`,
  "// @description  Stops iOS Safari keyboard jumping, accidental focus drops, and tap latency on krillion.io/party without changing any graphics.",
  "// @match        https://krillion.io/party*",
  `// @updateURL    ${base}/krillion-mobile-fix.user.js`,
  `// @downloadURL  ${base}/krillion-mobile-fix.user.js`,
  "// @run-at       document-idle",
  "// @grant        none",
  "// ==/UserScript==",
  "",
].join("\n");

const userScript = meta + js + "\n";

fs.writeFileSync(path.join(out, "krillion-mobile-fix.user.js"), userScript);
fs.writeFileSync(path.join(dist, "krillion-mobile-fix.user.js"), userScript);

const sizeKb = `${(Buffer.byteLength(userScript) / 1024).toFixed(1)} KB`;
const tpl = path.join(root, "src/index.template.html");
let html = fs.readFileSync(tpl, "utf8");
for (const [k, v] of Object.entries({
  VERSION: pkg.version,
  BASE_URL: base,
  BUNDLE_SIZE_KB: sizeKb,
})) {
  html = html.replaceAll(`{{${k}}}`, v);
}
fs.writeFileSync(path.join(out, "index.html"), html);

console.log(`Built krillion-mobile-fix.user.js (${sizeKb}, v${pkg.version})`);
