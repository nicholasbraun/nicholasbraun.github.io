# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with
code in this repository.

Nicholas Braun's portfolio and blog at nicholasbraun.de: a Nuxt 4 site with
@nuxt/content 3, generated statically and served from GitHub Pages. The repo is
public.

## Commands

```sh
npm install
npm run dev                               # dev server on localhost:3000
npx nuxt build --preset github_pages      # the build CI deploys
npx nuxt typecheck                        # vue-tsc over app/ and server/
npx prettier --check <files>              # .prettierrc: 80 cols, prose wrapped
npm run sync-cv                           # refresh the CV PDF from Reactive Resume
```

The repo's checks are the build, `nuxt typecheck` and `prettier --check` on the
files you touched. There is no test suite yet.

## Architecture

- **Pages are content.** `content.config.ts` defines the collections:
  `content/*.md` are the site's pages, `content/blog/*.md` the blog posts. The
  numeric filename prefix (`1.index.md`, `2.engineering.md`) orders the main
  navigation, and each page's `navigation.title` is its nav label
  (`navigation: false` keeps a page out of it). `app/pages/[...slug].vue`
  renders every page; `app/pages/blog/` renders the blog.
- **The blog is hidden** but still published: `showBlog` in `nuxt.config.ts`
  switches off the RSS links and the blog's sitemap entries, and the blog page's
  frontmatter keeps it out of the navigation. Both change together to bring it
  back.
- **Markdown calls Vue components.** Components in `app/components/global/` are
  usable from Markdown via MDC (`::client-logos`, `:email-link{}`).
- **RSS and sitemap** are server routes in `server/routes/`, prerendered at
  build time (`nitro.prerender.routes` in `nuxt.config.ts`).
- **Engineering, consulting and projects:** the engineering page offers Nicholas
  as a team member billed by time and as fixed-price engagements, and the
  projects page is the past work behind them. The two link to each other. The
  consulting page offers engagements that help a client's own team build. The
  projects page links to it, but isn't presented as proof of that offer.
- **Old URLs** forward through `routeRules` in `nuxt.config.ts`: the static
  build writes each one as a page with a meta refresh, because GitHub Pages has
  no server redirects. The rule is enough on its own: Nuxt prerenders its path
  without an entry in `nitro.prerender.routes`.
- **Analytics** is Plausible, loaded from the `<head>` in `nuxt.config.ts`.
  Outbound links and PDF/XML downloads are counted there, so links need no click
  handlers. Custom events go through `app/utils/analytics.ts`.
- **Contact links:** each offer has its own `:email-link{offer="..."}`, which
  reads "Ask about this". The offer's name becomes the email's subject, the
  `offer` property of the "Email Click" event and, visually hidden, part of the
  link's accessible name. A general contact link has no `offer` and shows the
  address; each page has at most one.
- **The CV** is authored in a Reactive Resume instance that is reachable only
  from the owner's tailnet, so CI cannot fetch it. `scripts/sync-cv.mjs` pulls
  the resume tagged `master` and writes `public/nicholas-braun-cv.pdf`, which is
  committed; machine-specific paths come from `.env` (see `.env.example`). The
  `[cv]` nav link in `app/components/MainNavigation.vue` points at that file.
- **Deploy:** every push to `main` builds and deploys via
  `.github/workflows/deploy.yml`.

## Conventions

- CV syncs are the only commits that go straight to `main`. Every other change
  gets a branch and lands as a pull request.
- The domain glossary is `CONTEXT.md`. Decision records go in `docs/adr/`,
  research briefs in `docs/research/`.
- Nothing machine-specific (local paths, hostnames, keys) goes into the repo: it
  is public. Such values belong in `.env`, which is gitignored.
