// https://nuxt.com/docs/api/configuration/nuxt-config

// Handed to the Plausible loader in the <head> snippet below. The options have
// to ride along on that first init() call: the loader only stashes them, and
// the real script reads them once, when it finishes loading.
const plausibleOptions = {
  outboundLinks: true,
  // Replaces Plausible's default extension list rather than extending it, so
  // it names every extension the site actually links to.
  fileDownloads: { fileExtensions: ["xml", "pdf"] },
};

// The blog stays published at /blog, but while this is false nothing points to
// it: no RSS link in the footer or <head>, no blog entries in the sitemap. To
// bring it back, set this to true and restore the navigation entry in
// content/5.blog.md.
const showBlog = false;

export default defineNuxtConfig({
  modules: ["@nuxt/content"],
  devtools: { enabled: true },
  compatibilityDate: "2024-04-03",
  ssr: true,
  runtimeConfig: {
    public: {
      siteUrl: "https://nicholasbraun.de",
      showBlog,
    },
  },
  app: {
    head: {
      htmlAttrs: { lang: "en" },
      titleTemplate: "%s | Nicholas Braun",
      meta: [
        {
          name: "description",
          content:
            "Nicholas Braun — Senior Backend & AI Engineer, freelance. Backends and fullstack products in Go, TypeScript and Node.js, with AI features where they earn their place.",
        },
        { property: "og:type", content: "website" },
        { property: "og:site_name", content: "Nicholas Braun" },
        { property: "og:locale", content: "en_US" },
        {
          property: "og:image",
          content: "https://nicholasbraun.de/og-image.png",
        },
        { name: "twitter:card", content: "summary" },
        { name: "author", content: "Nicholas Braun" },
      ],
      link: [
        { rel: "preconnect", href: "https://plausible.io" },
        { rel: "icon", type: "image/svg+xml", href: "/favicon.svg" },
        { rel: "icon", type: "image/x-icon", href: "/favicon.ico" },
        {
          rel: "icon",
          type: "image/png",
          sizes: "32x32",
          href: "/favicon-32x32.png",
        },
        {
          rel: "icon",
          type: "image/png",
          sizes: "16x16",
          href: "/favicon-16x16.png",
        },
        {
          rel: "apple-touch-icon",
          sizes: "180x180",
          href: "/apple-touch-icon.png",
        },
        { rel: "manifest", href: "/site.webmanifest" },
        ...(showBlog
          ? [
              {
                rel: "alternate",
                type: "application/rss+xml",
                title: "RSS Feed",
                href: "/rss.xml",
              },
            ]
          : []),
      ],
      script: [
        {
          async: true,
          src: "https://plausible.io/js/pa-AOIR4PhGlK7-HIkuq6ISs.js",
        },
        {
          innerHTML:
            "window.plausible=window.plausible||function(){(plausible.q=plausible.q||[]).push(arguments)},plausible.init=plausible.init||function(i){plausible.o=i||{}};plausible.init(" +
            JSON.stringify(plausibleOptions) +
            ")",
        },
      ],
    },
  },
  // Keeps old /services links working. GitHub Pages can't redirect, so the build
  // prerenders each rule as a page that forwards; its path has to be listed in
  // nitro.prerender.routes too, because no page links to it.
  routeRules: {
    "/services": { redirect: { to: "/engineering", statusCode: 301 } },
  },
  nitro: {
    prerender: {
      autoSubfolderIndex: false,
      routes: ["/rss.xml", "/sitemap.xml", "/services"],
    },
  },
  content: {
    build: {
      markdown: {
        highlight: {
          theme: {
            default: "catppuccin-latte",
            dark: "catppuccin-mocha",
          },
          langs: ["go"],
        },
      },
    },
  },
});
