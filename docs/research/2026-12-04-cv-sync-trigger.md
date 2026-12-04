# Research: Updating the site when a master CV changes

2026-12-04 · for feature notes (projects page and CV download kept in step with
the master CV) · stack: Nuxt 4.3 + @nuxt/content 3.11, static build to GitHub
Pages via Actions (checkout@v7, upload-pages-artifact@v5, deploy-pages@v5);
self-hosted Reactive Resume v6, reachable only inside the owner's tailnet

## TL;DR

- Reactive Resume has **no outbound webhooks**. It does have a per-resume SSE
  stream (`GET /api/openapi/resumes/{id}/updates`) that a long-running process
  can hold open, and `updatedAt` on the resume list for polling.
- `updatedAt` moves on **every editor autosave** (500 ms after typing stops), so
  a naive watcher publishes half-finished edits. Debounce with a quiet period,
  or key off named versions.
- GitHub-hosted runners cannot reach a tailnet-only service unless they join it
  (`tailscale/github-action@v4` + workload identity federation). That works, but
  every poll joins the tailnet, about 10–20% of runs are reported to fail the
  connectivity check, and the Reactive Resume key would sit in GitHub.
- Scheduled workflows in a public repo **switch off after 60 days without
  repository activity**, which a rarely changing CV will hit. Runs can also be
  hours late.
- A watcher on an always-on tailnet host that fetches, commits and pushes keeps
  every credential inside the tailnet and needs nothing from GitHub's scheduler.

## What changed since training

- From training I'd have said Reactive Resume has no API keys and a public JSON
  at `/api/resume/public/{username}/{slug}`. v6 has an OpenAPI REST API under
  `/api/openapi` with `x-api-key`, an MCP server, and the public JSON at
  `/api/openapi/resumes/{username}/{slug}` (without `updatedAt`).
  (reactive-resume v6 source, docs.rxresu.me)
- API keys are **read-only** or **read, write and delete**, but always
  account-wide (applications, career data and AI-provider metadata included).
  Read-only became the default in v6.1.0 (2026-11-04); before that the default
  is full. Keys expire after 30 days, 90 days or never, and revoke instantly;
  there is no rotate.
- PDFs are rendered in-process by Forme (`@formepdf/core`); no headless browser.
  Rendering still needs the instance up, and is limited to 5 PDF downloads per
  minute per resume.
- Checked on the instance: two renders of an unchanged resume are
  **byte-identical**, so committing the PDF does not churn.
- Tailscale's GitHub Action is at v4 (v4.4.0, 2026-10-29). Workload identity
  federation via GitHub OIDC went GA on 2026-02-19, so no Tailscale secret needs
  storing.
- A `workflow_dispatch` from outside needs only fine-grained **Actions: write**;
  `repository_dispatch` needs **Contents: write**.
- New in GitHub Actions in 2026: `timezone:` on schedules, `queue: max` on
  concurrency groups, workflow dispatch returning the run ID.

## Approaches

### A. Watcher on an always-on tailnet host, pushes to the repo

A timer (systemd `Persistent=true`, cron or launchd) or a long-running SSE
subscriber on a machine in the tailnet. It checks `updatedAt` of the master CVs,
waits for a quiet period, runs the sync (data file and PDF), commits only on a
real change, and pushes with a write deploy key scoped to this repo. The push
triggers the existing `deploy.yml`.

- Credentials (the Reactive Resume key, the deploy key) never leave the tailnet.
- No dependency on GitHub's scheduler or Tailscale's CI integration.
- Costs: the host must be awake; a repo checkout and push credential live on it;
  the push can race a manual push (`pull --rebase` first).
- A deploy-key push probably triggers `on: push` workflows. Only `GITHUB_TOKEN`
  pushes are documented as not triggering them. Unverified.

### B. Scheduled GitHub workflow that joins the tailnet

`on: schedule` → `tailscale/github-action@v4` (OIDC, `tag:ci`, ephemeral) →
fetch → commit if changed → build and deploy **in the same run** (a
`GITHUB_TOKEN` push does not trigger `deploy.yml`).

- No machine to keep running.
- Costs:
  - The Reactive Resume key (account-wide) becomes a GitHub secret.
  - The tailnet policy must be tightened to one grant,
    `tag:ci → tag:resume:443`, or `tag:ci` reaches everything.
  - Custom-domain DNS on the runner is fiddly.
  - 10–20% of runs are reported to fail the connectivity check
    (tailscale/github-action#263).
  - The free plan allows 1,000 ephemeral minutes a month (not enforced yet).
  - The 60-day schedule disable applies.

### C. Host relays a trigger, CI does the work

A tailnet host fires `workflow_dispatch`; the workflow then joins the tailnet as
in B. This gets better trigger timing than cron while keeping all of B's tailnet
cost, so it is only worth it if CI must do the fetching.

## Candidates

| Name                                       | Latest (date)       | Maintenance                          | Fit with our stack                                                              | Verdict                                        |
| ------------------------------------------ | ------------------- | ------------------------------------ | ------------------------------------------------------------------------------- | ---------------------------------------------- |
| Reactive Resume SSE `resumes/{id}/updates` | v6 (2026)           | active                               | needs a long-running process on the tailnet                                     | consider for A, if near-instant updates matter |
| Polling `updatedAt` via the OpenAPI list   | v6                  | active                               | works from any tailnet host; existing sync script already talks to the instance | consider for A                                 |
| Named versions as a "release" signal       | v6                  | active                               | explicit owner action in the editor                                             | consider, if the owner wants a publish step    |
| tailscale/github-action                    | v4.4.0 (2026-10-29) | active, open reliability issues      | GitHub OIDC, ephemeral `tag:ci`                                                 | consider only for B/C                          |
| Keepalive actions (dummy commits)          | n/a                 | one disabled by GitHub Staff for ToS | public repo                                                                     | avoid                                          |

## Pitfalls

- Autosave moves `updatedAt` many times per editing session. Without a quiet
  period the site publishes half-finished edits.
- The existing sync aborts when more than one resume carries the tag it looks
  for. A duplicated master keeps its tags unless renamed (Reactive Resume's
  duplicate defaults name and tags to the original's).
- `deploy.yml` has no concurrency group. Overlapping `deploy-pages` runs can
  fail with "in progress deployment". The Pages starter uses `group: pages`,
  `cancel-in-progress: false`.
- A ruleset requiring PRs on `main` blocks a bot push unless the pusher is on
  the bypass list (`GITHUB_TOKEN` cannot be).
- The repo is public. Whatever the sync writes is published, so it must
  whitelist the CV sections it exports (never the header's contact and rate
  fields, or references, unless decided).
- Scheduled workflows: delayed or dropped under load, disabled after 60 days of
  no activity; "activity" is undefined.

## Recommendation

Evidence points to **A**: the instance is tailnet-only, so whoever fetches must
be in the tailnet, and a host in the tailnet is already there. B adds a
credential in GitHub, a tighter tailnet policy, and two schedulers' failure
modes to reach the same place.

**Outcome (grilling, 2026-12-04):** none of the automated triggers was chosen.
The owner runs a skill and script by hand after editing a master CV, on a
machine in the tailnet. That avoids publishing half-finished autosaves, adds no
always-on process, and keeps the API key where it is. The cost is that the site
goes stale if the run is forgotten.

## For grilling

- Which machine runs the watcher: the always-on host that runs Reactive Resume,
  or this Mac?
- What counts as "the master CV changed": any saved edit after a quiet period
  (how long?), or only a named version?
- Poll on a timer, or hold the SSE stream open?
- What may the watcher push: straight to `main`, or a PR the owner merges?
- Does the watcher get its own read-only, expiring API key?

## Unverified

- Deploy-key pushes trigger `on: push` workflows (only `GITHUB_TOKEN` pushes are
  documented as not triggering).
- Whether a workflow's own commits count as "repository activity" for the 60-day
  rule.

## Sources

- reactive-resume v6 source: `packages/api/src/features/resume/event-router.ts`,
  `events.ts`, `packages/api/src/context.ts`, `features/auth/router.ts`,
  `packages/db/src/schema/resume.ts`,
  `apps/server/src/http/public-resume-pdf.ts`, `packages/mcp/src/tools.ts`,
  `docs/guides/using-the-mcp-server.mdx`; v6.1.0 changelog (2026-11-04)
- https://docs.rxresu.me/guides/using-the-api ;
  https://docs.rxresu.me/guides/undoing-changes-and-version-history (read
  2026-12-04)
- https://docs.github.com/en/actions/reference/workflows-and-actions/events-that-trigger-workflows
  (undated, read 2026-12-04)
- https://docs.github.com/en/actions/how-tos/write-workflows/choose-when-workflows-run/trigger-a-workflow
  (undated)
- https://docs.github.com/en/rest/authentication/permissions-required-for-fine-grained-personal-access-tokens
  (undated)
- https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-rulesets/creating-rulesets-for-a-repository
  (undated)
- https://docs.github.com/en/actions/reference/workflows-and-actions/deployments-and-environments
  (undated)
- https://docs.github.com/en/authentication/connecting-to-github-with-ssh/managing-deploy-keys
  (undated)
- https://github.blog/changelog/2026-02-19-workflow-dispatch-api-now-returns-run-ids
- https://github.blog/changelog/2026-03-19-github-actions-late-march-2026-updates/
- https://github.blog/changelog/2026-05-07-github-actions-concurrency-groups-now-allow-larger-queues
- https://github.com/orgs/community/discussions/201738 (2026-07-13)
- https://tailscale.com/kb/1276/github-action (2026-01-30);
  https://tailscale.com/blog/workload-identity-ga (2026-02-19);
  https://github.com/tailscale/github-action/releases (v4.4.0, 2026-10-29);
  issues #129, #158, #173, #263, #282, #324
- https://tailscale.com/kb/1324/grants (2026-07-24);
  https://tailscale.com/kb/1192/acl-samples (2026-02-02);
  https://tailscale.com/kb/1054/dns (2026-11-09);
  https://tailscale.com/kb/1111/ephemeral-nodes (2025-12-04);
  https://tailscale.com/kb/1251/pricing-faq (undated)
