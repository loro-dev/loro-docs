import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import test from "node:test";
import { getPageUrls } from "../lib/seo.mjs";

const root = new URL("../", import.meta.url);
const read = (path) => readFileSync(new URL(path, root), "utf8");
const routes = readdirSync(new URL("pages/", root), { recursive: true })
  .filter((path) => /\.(md|mdx)$/.test(path) && !path.split("/").some((part) => part.startsWith("_")))
  .map((path) => `/${path.replace(/\.(md|mdx)$/, "").replace(/(^|\/)index$/, "")}`.replace(/\/$/, "") || "/");

function links(html) {
  return [...html.matchAll(/<link\b[^>]*>/gi)].map(([tag]) =>
    Object.fromEntries([...tag.matchAll(/([\w-]+)="([^"]*)"/g)].map(([, key, value]) => [key.toLowerCase(), value]))
  );
}

for (const route of routes) {
  test(`built metadata: ${route}`, () => {
    const html = read(`.next/server/pages${route === "/" ? "/index" : route}.html`);
    assert.match(html, /<html\b[^>]*\slang="en"(?:\s|>)/, "English pages must declare their document language");
    const tags = links(html);
    const { canonicalUrl, chineseUrl } = getPageUrls(route);
    assert.deepEqual(tags.filter((link) => link.rel === "canonical").map((link) => link.href), [canonicalUrl]);
    assert.deepEqual(tags.filter((link) => link.hreflang === "zh").map((link) => link.href), chineseUrl ? [chineseUrl] : []);
    assert.match(html, /<title>[^<]+<\/title>/);
    assert.match(html, /property="og:site_name" content="Loro"/);
    assert.match(html, /property="og:locale" content="en_US"/);
    const descMatch = html.match(/<meta\s+name="description"\s+content="([^"]+)"/i);
    assert.ok(descMatch, `${route} must emit a meta description`);
    assert.ok(
      descMatch[1].length >= 70 && descMatch[1].length <= 165,
      `${route} meta description length ${descMatch[1].length} out of range (70-165): ${descMatch[1]}`
    );
    const h1Count = [...html.matchAll(/<h1(?:\s|>)/gi)].length;
    assert.equal(h1Count, 1, `${route} must render exactly 1 <h1>, got ${h1Count}`);
    const ldMatch = html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/);
    assert.ok(ldMatch, `${route} must emit JSON-LD structured data`);
    const ld = JSON.parse(ldMatch[1]);
    const types = (ld["@graph"] || [ld]).map((n) => n["@type"]);
    if (route === "/" || route === "/about") {
      assert.ok(types.includes("Organization"), `${route} must include Organization schema`);
    } else if (route === "/blog" || route === "/changelog") {
      assert.ok(types.includes("ItemList"), `${route} must include ItemList schema`);
    } else if (route.startsWith("/blog/") || route.startsWith("/changelog/")) {
      assert.ok(types.includes("BlogPosting"), `${route} must include BlogPosting schema`);
      assert.match(html, /property="article:modified_time"/, `${route} must emit article:modified_time`);
    } else if (route === "/docs" || route.startsWith("/docs/")) {
      assert.ok(types.includes("TechArticle"), `${route} must include TechArticle schema`);
      assert.match(html, /property="article:modified_time"/, `${route} must emit article:modified_time`);
    }
    const chineseButton = [...html.matchAll(/<button\b([^>]*)>([\s\S]*?)<\/button>/g)]
      .find(([, , content]) => content.includes("中文"));
    assert.ok(chineseButton, "language menu must remain available");
    assert.equal(/\bdisabled(?:=|\s|$)/.test(chineseButton[1]), !chineseUrl);
  });
}

test("built routing manifest and sitemap do not publish API helper pages", () => {
  const manifest = JSON.parse(read(".next/server/pages-manifest.json"));
  const sitemapIndex = read("public/sitemap.xml");
  const sitemap0 = read("public/sitemap-0.xml");
  assert.match(sitemapIndex, /https:\/\/loro\.dev\/sitemap-0\.xml/);
  assert.doesNotMatch(sitemap0, /https:\/\/(?!loro\.dev)/);
  for (const route of ["/docs/api/indent", "/docs/api/method"]) {
    assert.equal(manifest[route], undefined);
    assert.ok(!sitemap0.includes(`${route}<`));
  }
  assert.ok(manifest["/docs/api/js"]);
});


test("CRDT article renders a title, topic headings, and its own social image", () => {
  const html = read(".next/server/pages/blog/crdt-is-not-enough.html");
  assert.equal([...html.matchAll(/<h1\b/g)].length, 1);
  assert.ok([...html.matchAll(/<h2\b/g)].length >= 10);
  assert.match(html, /property="og:image" content="https:\/\/loro\.dev\/images\/crdt-is-not-enough\.png"/);
});
