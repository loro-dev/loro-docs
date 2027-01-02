import chineseRoutes from "./chinese-routes.mjs";

const translatedPaths = new Set(chineseRoutes.routes);

export const SITE_URL = "https://loro.dev";
export const SITE_NAME = "Loro";
export const DEFAULT_LOGO_URL = `${SITE_URL}/LORO_PURE.svg`;

const ORGANIZATION_SCHEMA = {
  "@type": "Organization",
  "@id": `${SITE_URL}/#organization`,
  name: SITE_NAME,
  url: SITE_URL,
  logo: {
    "@type": "ImageObject",
    url: DEFAULT_LOGO_URL,
  },
  sameAs: [
    "https://github.com/loro-dev/loro",
    "https://x.com/loro_dev",
    "https://bsky.app/profile/loro.dev",
    "https://discord.com/invite/tUsBSVfqzf",
    "https://lody.ai",
  ],
};

/** Return a stable pathname for canonical URLs, without query or fragment. */
export function normalizePath(asPath = "/") {
  const pathname = (asPath || "/").split(/[?#]/)[0];
  const absolutePath = pathname.startsWith("/") ? pathname : `/${pathname}`;
  return absolutePath.replace(/\/+$/, "") || "/";
}

export function hasChineseTranslation(asPath) {
  return translatedPaths.has(normalizePath(asPath));
}

export function getPageUrls(asPath) {
  const pathname = normalizePath(asPath);
  return {
    pathname,
    canonicalUrl: `${SITE_URL}${pathname}`,
    chineseUrl: hasChineseTranslation(pathname)
      ? `https://cn.loro.dev${pathname}`
      : undefined,
  };
}

export function buildStructuredData({
  pathname,
  pageTitle,
  description,
  ogImage,
  datePublished,
  dateModified,
  blogItems = [],
  changelogItems = [],
}) {
  const normalized = normalizePath(pathname);
  const url = `${SITE_URL}${normalized === "/" ? "/" : normalized}`;
  const graph = [];

  if (normalized === "/" || normalized === "/about") {
    graph.push(ORGANIZATION_SCHEMA);
  }

  if (normalized === "/") {
    graph.push({
      "@type": "WebSite",
      "@id": `${SITE_URL}/#website`,
      name: SITE_NAME,
      url: SITE_URL,
      description,
      publisher: { "@id": `${SITE_URL}/#organization` },
    });
    graph.push({
      "@type": "SoftwareSourceCode",
      "@id": `${SITE_URL}/#software`,
      name: "Loro",
      description,
      url: SITE_URL,
      codeRepository: "https://github.com/loro-dev/loro",
      license: "https://opensource.org/licenses/MIT",
      programmingLanguage: ["Rust", "TypeScript", "WebAssembly", "Swift"],
      author: { "@id": `${SITE_URL}/#organization` },
    });
  } else if (normalized === "/blog" && blogItems.length > 0) {
    graph.push({
      "@type": "ItemList",
      name: "Loro Blog",
      url,
      numberOfItems: blogItems.length,
      itemListElement: blogItems.map((item, idx) => ({
        "@type": "ListItem",
        position: idx + 1,
        name: item.name,
        url: item.url,
      })),
    });
  } else if (normalized === "/changelog" && changelogItems.length > 0) {
    graph.push({
      "@type": "ItemList",
      name: "Loro Changelog",
      url,
      numberOfItems: changelogItems.length,
      itemListElement: changelogItems.map((item, idx) => ({
        "@type": "ListItem",
        position: idx + 1,
        name: item.name,
        url: item.url,
      })),
    });
  } else if (normalized.startsWith("/blog/") || normalized.startsWith("/changelog/")) {
    graph.push({
      "@type": "BlogPosting",
      headline: pageTitle,
      description,
      url,
      mainEntityOfPage: { "@type": "WebPage", "@id": url },
      image: [ogImage],
      ...(datePublished ? { datePublished } : {}),
      ...(dateModified ? { dateModified } : {}),
      author: {
        "@type": "Organization",
        name: SITE_NAME,
        url: SITE_URL,
      },
      publisher: {
        "@type": "Organization",
        name: SITE_NAME,
        url: SITE_URL,
        logo: {
          "@type": "ImageObject",
          url: DEFAULT_LOGO_URL,
        },
      },
    });
  } else if (normalized === "/docs" || normalized.startsWith("/docs/")) {
    graph.push({
      "@type": "TechArticle",
      headline: pageTitle,
      description,
      url,
      mainEntityOfPage: { "@type": "WebPage", "@id": url },
      image: [ogImage],
      ...(datePublished ? { datePublished } : {}),
      ...(dateModified ? { dateModified } : {}),
      author: {
        "@type": "Organization",
        name: SITE_NAME,
        url: SITE_URL,
      },
      publisher: {
        "@type": "Organization",
        name: SITE_NAME,
        url: SITE_URL,
        logo: {
          "@type": "ImageObject",
          url: DEFAULT_LOGO_URL,
        },
      },
    });
  }

  if (graph.length === 0) return null;
  return {
    "@context": "https://schema.org",
    "@graph": graph,
  };
}
