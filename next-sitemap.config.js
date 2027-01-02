/** @type {import('next-sitemap').IConfig} */
const fs = require("node:fs");
const path = require("node:path");

function loadPageMeta() {
  try {
    const file = fs.readFileSync(
      path.join(__dirname, "lib", "seo-metadata.generated.mjs"),
      "utf8"
    );
    const jsonMatch = file.match(/export default (\{[\s\S]*\});/);
    if (!jsonMatch) return {};
    return JSON.parse(jsonMatch[1]).pageMeta || {};
  } catch {
    return {};
  }
}

const pageMeta = loadPageMeta();

module.exports = {
  siteUrl: process.env.SITE_URL || "https://loro.dev",

  generateRobotsTxt: true,

  // API-reference helpers are components, never indexable pages.
  exclude: ["/docs/api/indent", "/docs/api/method"],

  transform: async (config, routePath) => {
    const normalized = routePath.replace(/\/+$/, "") || "/";
    const meta = pageMeta[normalized];
    return {
      loc: routePath,
      changefreq: config.changefreq,
      priority: normalized === "/" ? 1.0 : config.priority,
      lastmod: meta?.dateModified || (config.autoLastmod ? new Date().toISOString() : undefined),
    };
  },
};
