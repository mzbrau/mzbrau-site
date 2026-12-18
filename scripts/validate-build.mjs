import { gzipSync } from "node:zlib";
import { readFileSync, readdirSync, statSync } from "node:fs";
import path from "node:path";

const dist = path.resolve("dist");
const html = readFileSync(path.join(dist, "index.html"), "utf8");
if (/babylon|museum-|FreeCamera/i.test(html)) {
  throw new Error("Landing HTML preloads the museum. Babylon should load only after entering.");
}
const assetHrefs = [...html.matchAll(/(?:src|href)="\.\/([^"]+)"/g)].map((match) => match[1]);
const initial = ["index.html", ...assetHrefs.filter((href) => !href.endsWith(".svg"))];

function bytes(file) {
  const absolute = path.join(dist, file);
  const data = readFileSync(absolute);
  return gzipSync(data).length;
}

let transfer = 0;
const cssFiles = [];
for (const file of initial) {
  const size = bytes(file);
  transfer += size;
  if (file.endsWith(".css")) cssFiles.push(file);
  const source = readFileSync(path.join(dist, file), "utf8");
  if (file.endsWith(".js") && (source.includes("FreeCamera") || source.includes("babylon-"))) {
    throw new Error(`${file} includes the museum engine. Babylon should load only after entering.`);
  }
}

for (const css of cssFiles) {
  const text = readFileSync(path.join(dist, css), "utf8");
  const fonts = [...text.matchAll(/url\((\.\/)?([^)]+?\.woff2)\)/g)].map((match) => match[2].replace(/^\.\//, ""));
  for (const font of fonts) {
    const fontPath = path.join(path.dirname(css), font);
    transfer += gzipSync(readFileSync(path.join(dist, fontPath))).length;
  }
}

const limit = 300 * 1024;
if (transfer > limit) {
  throw new Error(`Landing transfer is ${transfer} bytes gzip, above ${limit}.`);
}

const museum = readdirSync(path.join(dist, "assets")).filter((file) => file.startsWith("museum-") && file.endsWith(".js"));
if (museum.length === 0) throw new Error("Museum chunk was not emitted.");
const museumGzip = bytes(path.join("assets", museum[0]));
if (museumGzip > 1.5 * 1024 * 1024) {
  throw new Error(`Museum chunk is ${museumGzip} bytes gzip.`);
}

if (html.includes("screenshots/") || html.includes("artwork/")) {
  throw new Error("Landing HTML should not reference museum screenshots or artwork.");
}

const total = walk(dist).reduce((sum, file) => sum + statSync(file).size, 0);
console.log(
  `landing gzip ${Math.round(transfer / 1024)}KB, museum gzip ${Math.round(museumGzip / 1024)}KB, dist ${Math.round(total / 1024)}KB`,
);

function walk(dir) {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const next = path.join(dir, entry.name);
    return entry.isDirectory() ? walk(next) : [next];
  });
}
