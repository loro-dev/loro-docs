import React from "react";
import { useRouter } from "next/router";
import { useConfig } from "nextra-theme-docs";
import Image from "next/image";
import Footer from "./components/landing/Footer";
import LanguageDropdown from "./components/LanguageDropdown";
import { buildStructuredData, getPageUrls } from "./lib/seo.mjs";
import seoMetadata from "./lib/seo-metadata.generated.mjs";

const DEFAULT_TITLE = "Loro – Reimagine state management with CRDTs";
const DEFAULT_DESCRIPTION =
  "Loro is a high-performance CRDT library for building local-first, real-time collaborative apps — with rich text, movable trees, version control, and time travel.";
const DEFAULT_IMAGE = "https://loro.dev/og-image.jpg";

function formatPageTitle(metaTitle) {
  if (!metaTitle) return DEFAULT_TITLE;
  const trimmed = String(metaTitle).trim();
  if (/loro/i.test(trimmed)) return trimmed;
  if (/[–-]\s*loro$/i.test(trimmed)) return trimmed;
  return `${trimmed} – Loro`;
}

function MainWrapper({ children }) {
  const { asPath } = useRouter();
  const config = useConfig();
  const { pathname } = getPageUrls(asPath);
  const isChangelogDetail = pathname.startsWith("/changelog/");
  const meta = seoMetadata.pageMeta?.[pathname];
  const title = config.title ?? config.frontMatter?.title ?? meta?.title;
  const published = meta?.datePublished;

  if (!isChangelogDetail || !title) {
    return <>{children}</>;
  }

  return (
    <>
      <div className="mb-6">
        <h1 className="nx-mt-2 nx-text-4xl nx-font-bold nx-tracking-tight nx-text-slate-900 dark:nx-text-slate-100">
          {title}
        </h1>
        {published && (
          <time
            dateTime={published}
            className="nx-mt-2 nx-block nx-text-sm nx-text-gray-500 dark:nx-text-gray-400"
          >
            {published.slice(0, 10)}
          </time>
        )}
      </div>
      {children}
    </>
  );
}

export default {
  logo: (
    <span
      className="flex"
      style={{
        display: "flex",
        flexDirection: "row",
        justifyContent: "center",
        alignItems: "center",
        verticalAlign: "middle",
      }}
    >
      <Image
        src="/LORO_PURE.svg"
        alt="Logo"
        width={24}
        height={24}
        style={{ margin: "0 6px", display: "inline-block" }}
      />
      Loro
    </span>
  ),
  project: {
    link: "https://github.com/loro-dev/loro",
  },
  chat: {
    link: "https://discord.com/invite/tUsBSVfqzf",
  },
  navbar: {
    extraContent: <LanguageDropdown />,
  },
  docsRepositoryBase: "https://github.com/loro-dev/loro-docs/tree/main",
  footer: {
    text: "Loro 2024 ©",
    component: Footer,
  },
  main: MainWrapper,
  head: () => {
    const config = useConfig();
    const { asPath } = useRouter();
    const { pathname: normalizedPath, canonicalUrl, chineseUrl } = getPageUrls(asPath);
    // Nextra v3 moves reserved fields like `title`, `description`, `image`
    // out of `frontMatter` into top-level config. Fallback to frontMatter for
    // older content that still sets them there.
    const metaTitle = config.title ?? config.frontMatter?.title;
    const metaDescription =
      config.description ?? config.frontMatter?.description ?? DEFAULT_DESCRIPTION;
    const metaImage = config.image ?? config.frontMatter?.image;
    const pageTitle = formatPageTitle(metaTitle);
    const ogImage = new URL(metaImage || DEFAULT_IMAGE, "https://loro.dev").href;
    const isArticle =
      normalizedPath.startsWith("/blog/") ||
      normalizedPath.startsWith("/changelog/") ||
      normalizedPath === "/docs" ||
      normalizedPath.startsWith("/docs/");
    const ogType =
      normalizedPath.startsWith("/blog/") || normalizedPath.startsWith("/changelog/")
        ? "article"
        : "website";
    const routeDates = seoMetadata.pageMeta?.[normalizedPath];
    const datePublished = routeDates?.datePublished;
    const dateModified = routeDates?.dateModified;
    const structuredData = buildStructuredData({
      pathname: normalizedPath,
      pageTitle,
      description: metaDescription,
      ogImage,
      datePublished,
      dateModified,
      blogItems: seoMetadata.blogItems,
      changelogItems: seoMetadata.changelogItems,
    });

    return (
      <>
        <script
          async
          src="https://us.umami.is/script.js"
          data-website-id="5a4c9e46-22c9-46ee-82d8-901253485cf1"
        />
        <title>{pageTitle}</title>
        <meta name="msapplication-TileColor" content="#fff" />
        <meta name="theme-color" content="#fff" />
        <meta name="viewport" content="width=device-width, initial-scale=1.0" />
        <meta httpEquiv="Content-Language" content="en" />
        <meta name="description" content={metaDescription} />
        <meta property="og:site_name" content="Loro" />
        <meta property="og:locale" content="en_US" />
        <meta property="og:description" content={metaDescription} />
        <meta property="og:url" content={canonicalUrl} />
        <meta property="og:type" content={ogType} />
        <meta property="og:title" content={pageTitle} />
        <meta property="og:image" content={ogImage} />
        {isArticle && datePublished && (
          <meta property="article:published_time" content={datePublished} />
        )}
        {isArticle && dateModified && (
          <meta property="article:modified_time" content={dateModified} />
        )}
        <meta name="twitter:card" content="summary_large_image" />
        <meta name="twitter:title" content={pageTitle} />
        <meta name="twitter:description" content={metaDescription} />
        <meta name="twitter:image" content={ogImage} />
        <meta name="twitter:site:domain" content="loro.dev" />
        <meta name="twitter:site" content="@loro_dev" />
        <meta name="twitter:url" content={canonicalUrl} />
        <meta name="apple-mobile-web-app-title" content="Loro" />
        <link rel="canonical" href={canonicalUrl} />
        <link rel="alternate" hrefLang="en" href={canonicalUrl} />
        {chineseUrl && <link rel="alternate" hrefLang="zh" href={chineseUrl} />}
        <link rel="alternate" hrefLang="x-default" href={canonicalUrl} />
        {structuredData && (
          <script
            type="application/ld+json"
            dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }}
          />
        )}
      </>
    );
  },
  useNextSeoProps() {
    const { asPath } = useRouter();
    return {
      titleTemplate: asPath === "/" ? "%s" : "%s – Loro",
    };
  },
  sidebar: {
    defaultMenuCollapseLevel: 1,
    autoCollapse: true,
  },
  darkMode: true,
  nextThemes: {
    defaultTheme: "dark",
  },
};
