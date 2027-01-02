import assert from "node:assert/strict";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { resolve } from "node:path";
import test from "node:test";
import chineseRoutes from "../lib/chinese-routes.mjs";
import { buildStructuredData, getPageUrls, hasChineseTranslation, normalizePath } from "../lib/seo.mjs";

const root = new URL("../", import.meta.url);
const read = (path) => readFileSync(new URL(path, root), "utf8");

test("English document declares its language before client rendering", () => {
  assert.match(read("pages/_document.tsx"), /<Html\s+lang="en">/);
});

test("canonical paths exclude queries, fragments, and trailing slashes", () => {
  for (const path of [undefined, "", "/", "/?utm_source=test#top"]) {
    assert.equal(normalizePath(path), "/");
  }
  for (const path of ["docs/api/js", "/docs/api/js/", "/docs/api/js?utm_source=test#LoroDoc", "/docs/api/js#LoroDoc"]) {
    assert.equal(getPageUrls(path).canonicalUrl, "https://loro.dev/docs/api/js");
  }
});

test("only existing translations receive Chinese alternates", () => {
  assert.equal(getPageUrls("/docs/api/js?ref=test#intro").chineseUrl, "https://cn.loro.dev/docs/api/js");
  for (const path of ["/blog/crdt-is-not-enough", "/blog/mergeable-containers", "/changelog/v1.9.0", "/docs/advanced/jsonpath", "/new-untranslated-page"]) {
    assert.equal(hasChineseTranslation(path), false, path);
    assert.equal(getPageUrls(path).chineseUrl, undefined, path);
  }
  assert.equal(chineseRoutes.routes.length, new Set(chineseRoutes.routes).size);
  assert.ok(chineseRoutes.routes.every((path) => normalizePath(path) === path));
  assert.match(chineseRoutes.commit, /^[a-f0-9]{40}$/);
});

test("API helpers are outside the pages router and excluded from sitemaps", () => {
  for (const [oldName, component] of [["indent", "Indent"], ["method", "Method"]]) {
    assert.equal(existsSync(new URL(`pages/docs/api/${oldName}.jsx`, root)), false);
    assert.ok(existsSync(new URL(`components/api-reference/${component}.jsx`, root)));
    assert.ok(read("next-sitemap.config.js").includes(`/docs/api/${oldName}`));
    assert.ok(!read("public/sitemap-0.xml").includes(`/docs/api/${oldName}<`));
    assert.ok(!chineseRoutes.routes.includes(`/docs/api/${oldName}`));
  }
  const mdx = read("pages/docs/api/js.mdx");
  for (const match of mdx.matchAll(/import\s+(?:styles|Indent|Method)\s+from\s+"([^"]+)"/g)) {
    const imported = resolve(new URL("pages/docs/api/", root).pathname, match[1]);
    assert.ok(existsSync(imported) || existsSync(`${imported}.jsx`), match[1]);
  }
});

test("content does not contain nested URL schemes or punctuation inside known links", () => {
  const files = readdirSync(new URL("pages/", root), { recursive: true })
    .filter((path) => /\.(md|mdx)$/.test(path));
  for (const file of files) {
    const source = read(`pages/${file}`);
    assert.doesNotMatch(source, /https?:\/\/(?:github|twitter)\.com\/https?:\/\//, file);
    assert.doesNotMatch(source, /https:\/\/loro\.dev\/blog\/loro-richtext(?:。|%E3%80%82)/i, file);
    assert.doesNotMatch(source, /https?:\/\/www\.loro\.dev/i, file);
    assert.doesNotMatch(
      source,
      /\/docs\/advanced\/(?:replayable_event_graph|event_graph_walker|doc_state_and_oplog|shallow_snapshot)\b/,
      file
    );
  }
});

test("structured data emits Organization, SoftwareSourceCode, BlogPosting, TechArticle, and ItemList", () => {
  const home = buildStructuredData({
    pathname: "/",
    pageTitle: "Loro",
    description: "Loro CRDT",
    ogImage: "https://loro.dev/og-image.jpg",
  });
  const homeTypes = home["@graph"].map((n) => n["@type"]);
  assert.ok(homeTypes.includes("Organization"));
  assert.ok(homeTypes.includes("WebSite"));
  assert.ok(homeTypes.includes("SoftwareSourceCode"));

  const post = buildStructuredData({
    pathname: "/blog/v1.0",
    pageTitle: "Loro 1.0 – Loro",
    description: "Loro 1.0 release",
    ogImage: "https://loro.dev/og-image.jpg",
    datePublished: "2024-10-21T00:00:00.000Z",
    dateModified: "2025-11-10T00:00:00.000Z",
  });
  assert.equal(post["@graph"][0]["@type"], "BlogPosting");
  assert.equal(post["@graph"][0].datePublished, "2024-10-21T00:00:00.000Z");
  assert.equal(post["@graph"][0].dateModified, "2025-11-10T00:00:00.000Z");

  const doc = buildStructuredData({
    pathname: "/docs/concepts/crdt",
    pageTitle: "CRDT – Loro",
    description: "What are CRDTs",
    ogImage: "https://loro.dev/og-image.jpg",
    datePublished: "2024-01-01T00:00:00.000Z",
    dateModified: "2025-11-10T00:00:00.000Z",
  });
  assert.equal(doc["@graph"][0]["@type"], "TechArticle");

  const blogIndex = buildStructuredData({
    pathname: "/blog",
    pageTitle: "Loro Blog",
    description: "Loro Blog",
    ogImage: "https://loro.dev/og-image.jpg",
    blogItems: [{ name: "Loro 1.0", url: "https://loro.dev/blog/v1.0" }],
  });
  assert.equal(blogIndex["@graph"][0]["@type"], "ItemList");
  assert.equal(blogIndex["@graph"][0].numberOfItems, 1);
});
