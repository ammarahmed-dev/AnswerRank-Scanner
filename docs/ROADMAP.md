# AEOCheck Roadmap

## Content Draft

- [x] Keep provider error bodies and exceptions out of public generator logs while preserving failure status.

## FAQ retests

- [x] Distinguish redirected results before comparing FAQ counts or offering implementation help.

## Meta checker

- [x] Flag repeated canonical links in the HTML head and offer a free template retest.

## Schema guide

- [x] Make the existing Organization example runnable locally and verify the repair against published markup.

## Original research and earned links

- [x] Measure the impact of excluding failed homepage requests from the October root-rule analysis.

- [x] Compare training and search root rules from the October study. Provide a stable section link and dated aggregate CSV.
- [ ] Establish a private baseline of independently verified editorial linking domains and destination pages. Evaluate new public evidence separately from the weekly blog count. See [growth plan](GROWTH.md).

## Editorial cadence

- [x] Compare FAQ panel text in the HTML response, after script execution and after opening. Retest with scripting disabled.

- [x] Test a shared profile fallback and distinguish sameAs from parentOrganization across two company records.

- [x] Test a stale BreadcrumbList parent against a second CMS page and document the repair.

- [x] Test a CMS rebuild that overwrites the publication date in BlogPosting markup.

- [x] Reproduce a Microdata scope error and distinguish it from missing JSON-LD.

- [x] Test conflicting FAQ answers in the FAQ schema guide and show how to retest a template.

Publish three distinct new guides per Karachi week across all jobs. Count verified live additions only. Check draft PRs, review unmet reader tasks and write directly when the selector skips. Keep publication checks and source review. The schema hub enables follow-up guides on distinct questions.

## Implementation requests

- [x] Focus the first invalid enquiry field after controls are enabled. Retest the same error with the keyboard and preserve focus while editing.
- [x] Add an owner-only qualification worksheet and unsent scope draft for confirmed enquiries.
- [ ] When Content Draft skips, privately compare unmatched editorial tasks and missing prerequisite hubs against existing tool intent before expanding the topic map.

- [x] Let users choose visible topics and review an optional editable request. Keep the existing service form and manual submission.
- [ ] Verify private receipt, qualification and contribution separately from subscription outcomes. See [proposal review](ORGANIC-ASSET-PLAN.md#proposal-review).

## Navigation

- [x] Keep desktop Features open on the first click after hover. Support keyboard dismissal and native link traversal.

## FAQ validator

- [x] Separate template fragments from page scripts in both URL checks and explain how to retest rendered markup.

- [x] Show when the same URL returns fewer FAQ entries even if its declaration count stays constant.

- [x] Show the first three affected questions per FAQ declaration and count any remaining issues.

- [x] Recognize a single node under @graph and preserve its exact source in paste and URL checks.

- [x] Offer an explicit one-use scanner draft after a successful FAQ URL check. Keep submission manual.
- [x] Compare consecutive checks of one unchanged URL in memory. Separate field issues from disappearing markup and syntax errors.
- [ ] Verify recurring use with consented task receipts before considering persistent history. Keep qualified implementation enquiries separate.

## Scanner recommendations

- [x] Gate FAQPage suggestions on a flagged check and absent markup. Keep free local repair and URL retesting ahead of optional shared-template help.
- [ ] Compare completed retests and returning software use separately from qualified implementation enquiries. Verify consent, routing and private receipts before attribution or new measurement.

## Monitoring

- [x] Refresh open history after a successful scan. Distinguish a failed history read from an empty result and retry without a scan.

## Dashboard

- [x] Distinguish same-day scans and unchanged comparable scores in Recent scans. Keep retesting inside the selected report.

## Scanner upgrade
- [x] Open the matching visible fix from the priority plan. Preserve preview limits and keyboard focus.
- [x] Separate newly passing, still flagged and newly flagged checks on compatible scans. Show gaps in coverage and unavailable evidence.
- [x] Include status transitions and coverage gaps in compatible PDF retests. Keep first scans unchanged and explain incompatible history inline.
- [ ] Validate recurring client review with repeat use before expanding monitoring or agency features. Measure software activation separately from qualified implementation enquiries.

## Report issue navigation

- [x] (2026-12-16) Keep the selected issue and problem label visible when switching between findings with keyboard or pointer. Preserve focus and avoid scrolling when already visible.

## Subscription continuity

- [x] Use the permanent store portal for linked accounts, including legacy records. Keep signed links out of account responses.
- [ ] Verify merchant eligibility, sandbox lifecycle parity, one billing owner per subscription and the first settled renewal. Follow the [transition checklist](OPERATIONS-HANDOVER.md#subscription-continuity) before the provider shutdown. Keep implementation services separate.

## FAQ text checks

- [x] Prevent syntax failures from prompting duplicate markup before a retest.

- [x] (2026-12-15) Check inline question names and answer text in both FAQ input modes. Identify the first affected question and verify a free retest.

## Pasted schema results

- [x] (2026-12-15) Bring the pasted verdict or input error into keyboard focus and provide a direct return to the unchanged editor, including on short mobile screens.

## Scanner navigation

- [x] (2026-12-14) Give scanner links one focusable card destination. Check header clearance, URL hint fit, keyboard focus and submit visibility down to 320 × 568.

## 2026-12-14 — Organic service enquiries alongside software

- [x] Acknowledge a confirmed service save independently of owner mail. Test stalled mail, provider errors and unconfirmed saves with synthetic requests.
- [x] (2026-12-14) Carry the selected implementation package into the existing enquiry while keeping manual choice and draft text. Check the three card-to-form journeys at mobile and desktop sizes.
- [x] Offer repair and retest steps for actionable schema URL findings, with optional access to the existing implementation scope. Keep local work private.
- [ ] Verify enquiry storage and notification separately in an approved test environment. Establish consent and destination receipt before any additional measurement. Then review actual qualified enquiries and paid work separately from software activation and retention. See [organic asset plan](ORGANIC-ASSET-PLAN.md).

Source of truth for planned work. Claude owns and operates AEOCheck (see CLAUDE.md,
"Autonomous operation"): sessions pick the first unchecked item in the lowest-numbered phase,
ship it to production, and tick it here in the same change. Keep items small enough to ship
in one session. Claimed items have a `claude/wip-*` branch.

Status legend: `[ ]` todo, `[x]` done, `[~]` in progress / partially done (add a note).

Based on the full code review from 2026-10-03.

---

## Phase 1 - Critical revenue and security fixes

- [x] Patch the transitive semver range parser and verify the Next image dependency.

- [x] (2026-11-18, A01) Apply the narrow Next.js 16.4.5 security patch with matching ESLint config/compiler lock entries; recheck production audit, all regression/build/browser gates and same-commit production health. Broader dev-tool advisories and open dependency PRs remain separate.


- [x] (2026-10-27, A02/A11) Bound billing profile/RPC transport settlement and reject mutation redirects; retain exact receipts and retryable unknown outcomes without automatic retry/compensation. Durable recovery, ordering and live sandbox remain open.

- [x] (2026-10-27, A02/A11) Require valid authoritative billing profile rows before webhook acknowledgement/mutation; missing or malformed profiles remain retryable, valid event/rights policy unchanged. Durable recovery and live sandbox remain open.

- [x] (2026-10-27, audit A02/A11) Stop unavailable authenticated profile verification becoming Free/guest work; require bounded authoritative reads/bootstrap readback and a shared retryable 503 guard at every current API consumer. Valid rights/expiration and anonymous policy stay unchanged; client recovery and production signed-in acceptance remain open.


- [x] Paywall: guest/free scans were returned with `isFullReport: true`, unlocking the paid report for everyone (`app/api/scan/route.ts`)
- [x] Lemon Squeezy webhook: respect subscription `status`/`ends_at`, handle expired/refunded/resumed/payment-failed, allow downgrades, return 500 on DB failure so LS retries
- [x] Drop the `USING (true)` select policy on `compare_runs` (all reads go through the service role)
- [x] Remove committed test-account passwords from `AUDIT.md` (owner must still rotate/delete the accounts)
- [x] `/api/cron/followup-email` accepted `Bearer undefined` when `CRON_SECRET` was unset
- [x] SSRF hardening: shared `assertPublicUrl` (IPv6 brackets, mapped IPv4, CGNAT, 0.0.0.0, ULA), applied to competitor URLs, monitor URLs, audit crawler and every redirect hop; DNS re-checked at connect time (rebinding-safe undici agent)
- [x] Upgrade `next` to the patched 16.x release and apply non-breaking `npm audit fix`
- [x] Remaining high advisories: replaced `@vercel/og` with built-in `next/og`, dropped `@tabler/icons-webfont` (dashboard icons now Lucide); `npm audit` reports 0 vulnerabilities

- [x] (2026-10-25, audit A11) Propagate cancellation through manual monitor scans and stop disconnected audit scans before progress writes; bound ownership reads and retain already dispatched write outcomes. Durable jobs and signed-in acceptance remain open.

- [x] (2026-10-25, audit A07) Append audit page results and recalculate progress/aggregate/completion in a service-only transaction against current locked state; reject save-time duplicates and foreign targets. Durable jobs, leases and recovery remain open.

## Phase 2 - Foundations for safe automation

- [x] (2026-10-27, A15) Scope crawler browser error assertion to the tool message and exercise a second alert explicitly; avoid intermittent strict-selector failures from Next route announcements without weakening the browser gate.

- [x] CI workflow: typecheck + build on every push and PR (`.github/workflows/ci.yml`)
- [x] Rewrite `CLAUDE.md` so it matches the real stack (Next 16, Supabase auth, root `app/` + `lib/`, DeepSeek/OpenRouter/Gemini)
- [x] Add a test runner (Vitest) and unit tests for `lib/url-safety.ts`, `lib/usage-limits.ts` (key derivation), the webhook plan mapping and `lib/score-engine.ts`; run them in CI (`npm test`, `tests/`)
- [x] Add ESLint (`eslint-config-next`) and run it in CI (`npm run lint`, 0 errors)
- [x] Remove dead code: `/api/analyze`, `lib/score.ts`, `lib/openai.ts`, `lib/polar.ts`, `/api/stats/increment`, unused deps (`@polar-sh/nextjs`, `zod`, `openai`, `@google/genai`)
- [x] Remove committed logs (`dev.log`, `.next-dev-vs.log`) and `current_info.txt`; untrack `.claude/settings.local.json`
- [x] Fix `.env.example` (document `*_MONTHLY_*` limits, Lemon Squeezy vars, `CRON_SECRET`; remove Polar)
- [x] Rewrite `README.md` to describe the current product
- [x] Fix workflow script injection: inputs/step outputs passed via `env:` in blog-generate, backfill-images, content-draft and on-publish (pushing content to `main` is fine under the ownership model)

## Phase 3 - Correctness and reliability

- [x] (2026-10-27, A06/A11/A17) Cover user-triggered-only summary restrictions and test the crawler tool against the submitted page path/query; keep unverified policy responses unknown, bound streamed reads, and remove robots-based visibility/training guarantees from results and FAQ/schema. Preserve scanner scores/tool limits; reader provenance and broader acceptance remain open.

- [x] (2026-10-27, audit A12/A17) Correct live software-offer JSON-LD's negative monitor sentinel and unsupported catalog relationship; share existing published software offer facts and paid identifiers between pricing and checkout without changing prices, entitlements, variants or visible markup. Provider reconciliation/activation and other surfaces remain open.


- [x] (2026-10-27, audit A14) Resolve AI source destinations with bounded SSRF-safe HEAD checks; preserve unknown/capped/blocked outcomes and separate older citation methods. Destination checks are not answer entailment, live provider acceptance or ranking evidence; distributed spend and separate branded/unbranded series remain open.


- [x] (2026-10-27, audit A06/A11) Distinguish auxiliary-resource HTTP absence, scanner restrictions, invalid responses and incomplete fetches in saved/displayed evidence; use evidence-aware remediation and body-active deadlines without changing score credit/version. Reader provenance and crawler-purpose acceptance remain open.


- [x] (2026-10-27, audit A10/A14) Reconcile missing server SELECT/INSERT on ai_visibility_runs with explicit grants and RLS precondition; test actual base/repair SQL on clean/existing fixtures while preserving browser denial and saved observations. Production privilege verification gates operational acceptance; full baseline and live tracker/provider acceptance remain open.


- [x] (2026-10-27, audit A09/A11) Bound quota storage reads/reserve/release with ten-second deadlines, 4 KiB read/reserve JSON caps, redirect rejection and safe cleanup/logging. Keep uncertain reservations fail closed without retries; durable identity/expiry/reconciliation and signed-in acceptance remain open.


- [x] (2026-10-25, audit A03) Save a full one-time-plan report and consume its locked URL/counter in one service-only transaction; reject changed/exhausted rights and roll back both sides on failed writes. Purchase identity, up-front reservations and free-plan unlocked-report retests remain open.

- [x] (2026-10-25, audit A07) Recheck monthly/rolling audit caps and create the audit under an account transaction lock after discovery; keep early guards, preserve tier limits and reconcile the existing discovery-count field in historical installs. Durable discovery/job reservations remain open.

- [x] (2026-10-25, audit A08) Serialize monitor creation cap checks and inserts in a service-only per-account transaction; preserve current caps and duplicate handling, validate committed responses and fail closed without direct-write fallback. Signed-in and true contention acceptance remain open.

- [x] (2026-10-25, audit A08) Atomically insert monitor snapshots and advance schedules with a service-only owned-monitor RPC; share it across manual and cron scans and fail closed on persistence errors. Leases, idempotency and durable email outbox remain open.

- [x] (2026-10-25, audit A05) Record monitor scoring methods on new snapshots; suppress incompatible list/email deltas and break chart lines across changed/unknown methods. Nullable production column applied and verified; legacy observations preserved. Full signed-in/email acceptance remains open.

- [x] (2026-10-25, audit A05) Guard report/dashboard score and check deltas by recorded scoring-method compatibility; explain different/unknown methods without interpreting them as site improvement. Monitor/email history remains pending versioned snapshots.

- [x] (2026-10-25, audit A11) Bound remaining JSON application requests to 32 KiB, reject non-object roots, and validate contact/welcome field types before work. Checkout, monitor update and audit scan auth/ownership behavior is preserved. Signed webhook raw-body limits remain part of the separate billing work.

- [x] Atomic usage counting: `reserve_scan_usage` / `release_scan_usage` (migration `20261003_atomic_scan_usage.sql`, tested on Postgres 16: 50 concurrent requests at limit 5 -> exactly 5 granted). Scan and compare reserve up front, release on failure; legacy fallback until the migration is applied
- [x] Server-side paywall: `/api/scan` and `/api/reports/[id]` remove AI guidance (recommendations, quick win, content gap) and competitor results for viewers without full access (`lib/report-access.ts`); stored reports stay complete. Issue list stays (preview counts need it; fix text is static client content)
- [x] Public share links: "Copy share link" on reports (`/report?id=<uuid>`); `/api/reports/[id]` serves anyone with the link, owner-only unlocks, preview for everyone else; recipients do not trigger a scan or spend quota
- [x] Monitor cron: 4 concurrent scans within a 230 s budget (`lib/batch.ts`), oldest first, leftovers deferred to the next run; cron now daily (due thresholds unchanged, so email cadence is the same)
- [x] Reader fallback: fixed (it always failed: `X-Respond-With: no-content` made Jina return 400); HTML-only checks are "Not verified" (warn) on fallback scans, readability computed, CAPTCHA walls reported as blocked, report shows a limited-scan notice
- [x] Unify `isMasterAdmin`: admin only from MASTER_ADMIN_EMAILS via `/api/account` `isAdmin`; Agency customers no longer see the Admin tab / Master Admin badge
- [x] `getAuthContext`: profile is created only when missing (was a write on every authenticated request)
- [~] (2026-10-25, audit A02) Exact-body mutation receipts now commit atomically with whitelisted profile patches and optimistic state checks. Missing/failed writes stay retryable. Distinct-event ordering, failed/ignored inbox, authoritative recovery and live sandbox remain open; PR #9's fail-open implementation is superseded.
- [x] (2026-10-27, audit A10) Reconcile missing historical base definitions and retire the incomplete root schema entrypoint. Add the explicit fresh-install manifest and full real-SQL clean/known-historical upgrade tests, including RPC/access/FK/preserved-fixture checks. See supabase/README.md. Hosted Auth/Data API acceptance, arbitrary drift and lifecycle decisions remain open; no production bootstrap or DDL.
- [x] Fix stale copy: welcome email scan count from config, removed fake "87/100" stat (UA domain and APP_URL fixed earlier)
- [x] `UpgradeButton`: show checkout errors to the user; `/upgrade/success` now redirects to `/dashboard?upgraded=1`
- [x] Encode PostgREST filter values built from route params (audit scan, monitor scan); the rest use URLSearchParams
- [x] Remove debug `console.log` calls in `/api/compare`
- [~] Lint debt: internal links -> `next/link`; dashboard inner components no longer remount every render; AuditClient declaration order fixed (all three rules back to error). Unused variables and dead code removed (22 -> 17 warnings). Remaining: `react-hooks/set-state-in-effect` (11, fetch-then-set patterns in auth-adjacent clients: left alone on purpose, behavior risk outweighs the gain) and 6 intentional hard navigations via `window.location`
- [x] "25 AEO and GEO checks" is now true: added Canonical URL and Answer-Ready Headings (question-style H2/H3) checks; the engine runs exactly 25 (test-guarded)

## Phase 4 - Product upgrades

- [~] Real AI visibility tracking (spec in docs/RESEARCH.md): engine library (`lib/ai-visibility.ts`, Perplexity Sonar + Gemini grounded search: mention, citation, list position, rates) and admin-only `POST /api/ai-visibility` behind `AI_VISIBILITY_ENABLED` shipped. Next, once the owner decides plan placement:
  - [x] (2026-10-04) `ai_visibility_runs` table (migration `20261004_ai_visibility_runs.sql`), run history (`lib/ai-visibility-store.ts`, `GET /api/ai-visibility`)
  - [~] Admin-only tracker UI at `/ai-visibility` (noindex, not linked): brand + category + prompts editor, per-engine results, mention/citation history. Customer-facing placement on the report/dashboard waits for the plan decision
  - [x] (2026-10-18) Weekly runs for tracked brands: `ai_visibility_tracks` table (migration `20261018_ai_visibility_tracks.sql`), `/api/cron/ai-visibility` (daily 09:30 UTC, a track is due after 6 days; Pro 10 prompts x 2 engines, Agency 50; off unless `AI_VISIBILITY_ENABLED=true`), admin enrols a brand with `POST /api/ai-visibility {track:true}` and removes it with `DELETE ?domain=`. Remaining: customer-facing UI to add/remove tracked brands and show history; enrolment currently caps prompts at 10 (the admin API's `MAX_PROMPTS`), so Agency's 50-prompt cap needs the plan-aware limit when non-admins can enrol
  - [ ] Add OpenAI (Responses API web search) and Google AI Overviews (SERP API) engines
- [x] AI crawler access: new robots.txt parser (`lib/robots.ts`) with correct grouping, wildcard fallback, comments, longest-match; covers 12 AI crawlers incl. OAI-SearchBot, Claude-SearchBot, Perplexity-User, Google-Extended (was a wrong `googlebot-extended` token). `llms.txt` was already scored
- [x] Monitor history chart (sparkline already existed) and score-drop email alerts: drops of 5+ points get an alert subject, a banner naming the categories that fell, per-category deltas and a re-scan link (`lib/monitor-email.ts`)
- [~] "Limit reached" email shipped (once per month per user, `lib/limit-email.ts`; needs migration `20261003_limit_email.sql` and `RESEND_API_KEY`). Onboarding: welcome (day 0) and follow-up (day 3) exist. A day-7 email is deliberately NOT planned: the follow-up footer promises "no more than 2 emails total" to new users
- [x] (2026-10-04) "Since your last scan" comparison: a retest or rescan of the same URL by a signed-in user stores a compact summary of the previous report (`previous`: score, date, check statuses) in the new report, and the report shows the score change plus which checks improved or got worse (`lib/report-diff.ts`). No migration; also shown on the sample report.
- [~] Split `HomePageClient.tsx`, `ReportSectionNew.tsx`, `DashboardClient.tsx` into smaller components. (2026-10-12) `ReportSectionNew.tsx` 1,373 -> 1,077 lines: types and pure helpers moved verbatim to `lib/report-view-model.ts`, `MetaRow`/`PriorityColumn` to `app/components/ReportParts.tsx`. Remaining: the report's JSX sections, `HomePageClient.tsx`, `DashboardClient.tsx`
- [~] Consolidate icon libraries: Tabler webfont dropped; Lucide and Phosphor both remain (standardize on one) - Phosphor is only used for filled icons in 2 homepage files; swapping would visibly change the homepage for little gain (icons are tree-shaken). Low priority.
- [ ] Homepage mobile performance (Lighthouse mobile, local build: 73, FCP 2.8 s, LCP 4.6 s, TBT ~190 ms; production via proxy: 50):
  - [x] (2026-10-04) Lazy-load the Supabase browser client on the shared layout + homepage (`lib/supabase-browser-lazy.ts`): initial homepage JS 951 KB -> 728 KB raw. Lighthouse lab score unchanged (chunk still loads, after hydration). Remaining static importers are auth/dashboard pages only. Was: Lazy-load the Supabase browser client (218 KB chunk incl. Realtime) - `lib/supabase-browser.ts` has ~20 call sites in 17 files; make it async and load after first paint (auth is high-risk: test login, dashboard, scan with token)
  - [x] (2026-10-04) Static homepage sections moved to server component `HomeStaticSections.tsx` (HomePageClient 1,308 -> 1,112 lines; initial JS 728 -> 689 KB raw; lab score unchanged). Remaining: pricing/FAQ/testimonials still in the client component; LCP (4.1 s) is dominated by CSS and the hero, see next item
  - [x] (2026-10-04) Fonts self-hosted via `next/font/google` (Geist + Geist Mono): removes two render-blocking cross-origin stylesheet requests to fonts.googleapis.com plus two preconnects from every page
  - [x] (2026-10-04) Split route-exclusive CSS out of `globals.css`: `app/audit/audit.css`, `app/vs/vs.css`, `app/dashboard/dashboard.css`, imported by their route components (global stylesheet 229.8 KB -> 195.1 KB minified; the rest loads only on those routes). Verified: all 2,494 rules preserved, cascade-flip check (shorthand-aware, across media contexts; `vs-cta-section` kept global because a later `.launch-section` media rule beat it), pixel-identical screenshots before/after on /vs/profound, /audit, /audit/[id], /dashboard at 1280 and 390 px.
  - [ ] Further CSS weight: the remaining global stylesheet is still one blocking request (`compare-*` 16 KB and `monitor-*` 11 KB are used by both their pages and the homepage tabs, so they cannot be split the same way). `experimental.optimizeCss` has no effect in the App Router
- [~] Uptime check: `.github/workflows/uptime.yml` every 15 min, opens/closes a `uptime` GitHub issue (owner gets GitHub notifications). Error monitoring (Sentry) still needs an account (owner)

## Phase 5 - Continuous streams (run every weekend once Phases 1-3 are done or blocked)

- [x] (2026-10-25, owner request) Apply long-query discovery to the private GSC export and improve the existing SaaS guide for relevant product-discovery and measurement intent; preserve original dates/title and distinguish intent candidates from verified query/page mappings.
- [~] Targeted joint query/page evidence for shortlisted long-query intents is implemented and runtime-verified through the reviewed Overview (PR #43); the earlier 40-row retrieval blocker is resolved. Assess matching-window organic performance after data catches up, keeping raw metrics private and avoiding word-count-only prioritization.


- [x] (2026-10-25, owner request) Research AEO/GEO service presentation using Brickell Digital and tool-plus-service references; document the existing CTA/contact flow and a scoped delivery plan in [SERVICES-PRESENTATION-PLAN.md](SERVICES-PRESENTATION-PLAN.md).
- [~] (A17/A15 priority) Deliver services plan S01-S03: one implementation page, scoped enquiry intake and existing shared/report CTA journey; then S04-S06 discovery, verified private attribution and qualification review. Preserve software pricing/rights and avoid promises of AI placement. Initial page and CTA path are implemented; production valid-enquiry/readback and notification acceptance remain open.


- Revenue plan (2026-10-12, owner request; rationale in docs/RESEARCH.md):
  - [~] Utility-keyword pages. Done 2026-10-12: robots.txt tester (`/tools/robots-txt-tester`, full RFC 9309 matching with `*`/`$`, shows the deciding rule; 30 per month per client/IP). Done 2026-10-14: Open Graph checker (`/tools/open-graph-checker`, reuses the meta checker engine with OG-focused title, H1 and FAQ). FAQ schema validator (`/tools/faq-schema-validator`, 2026-10-14, reuses the schema checker). Utility pages done; next measure them in GSC. Was: robots.txt tester (reuse `lib/robots.ts` against a URL), Open Graph / social preview checker (reuse meta checker), FAQ schema validator page (reuse schema checker, query-matched), each with FAQ + services CTA + links from related posts
  - [ ] One "how to fix" post per failing scanner check (25 checks), each ending in the matching tool and scanner CTA; replaces new AEO-jargon posts
  - [ ] Free-to-paid hook: weekly monitoring email for one URL on Free (needs plan-limit decision, see Owner actions) and the AI visibility tracker once keys exist
  - [ ] Lead tracking: weekly count of `contact_messages` with subject "Optimization services" in the changelog; add a one-click admin view if volume justifies it
  - [ ] Real user problems to solve next (verify each against support emails and the monitored-URL list before building): site-wide scan from a sitemap (top 10 pages, one ranked fix list), per-check "fix it for me" copy-paste snippets beyond the Fix Pack, shareable before/after report for agencies

- [x] (2026-10-12, owner request) Lead-gen CTA "Need help optimizing for AEO, GEO and SEO?" (`ServiceCta`) on every blog post, all tool pages and /ai-seo-audit; links to `/contact?subject=services`, which preselects the new "Optimization services" subject (saved in `contact_messages` and emailed via Resend). Track: count `subject = 'Optimization services'` rows to measure leads per week.

- Features: grow AEOCheck into the best AEO/GEO tool for its price. Source ideas from
  `docs/RESEARCH.md`, add each as a concrete item here, then build it.
  - [x] Free AI crawler checker at `/tools/ai-crawler-checker` (robots.txt rules per AI crawler,
    search vs training vs user agents; 30 per month per client/IP).
  - [x] Free FAQ schema generator (client-side, no server cost) at `/tools/faq-schema-generator`
  - [x] Free schema markup checker at `/tools/schema-checker` (JSON-LD parse, types, missing required/recommended props; 30 per month per client/IP); report issues for schema checks link to it
  - [x] (2026-10-04) Free robots.txt generator for AI crawlers (`/tools/robots-txt-generator`: four policies, per-crawler custom, sitemap, extra disallow paths; output round-trips through the scanner's own parser in tests) and Organization + WebSite schema generator (`/tools/organization-schema-generator`; output passes the schema checker in tests). Both run in the browser. Report issues for AI bot access, robots.txt and schema now link the matching generators.
  - [x] (2026-10-04) Free sitemap checker (`/tools/sitemap-checker`): discovers the sitemap via robots.txt or default paths, validates XML, URL count, duplicates, foreign/http/query URLs, lastmod dates, follows up to 5 child sitemaps, spot-checks 8 URLs for status codes; 20 per month per client/IP. The report's Sitemap issue links to it.
  - [x] (2026-10-04) Free meta tag checker (`/tools/meta-tag-checker`): title, description, canonical, Open Graph (graded by the scanner's own checks via `runDeterministicChecks`, so tool and report always agree) plus robots meta, viewport, lang, Twitter card, og:url vs canonical, with live search-result and social-card previews. Report issues for title, meta description, canonical and OG tags link to it.
  - [x] (2026-10-04) Article schema generator (`/tools/article-schema-generator`: Article/BlogPosting/NewsArticle with author, dates, image, publisher; validates dates and URLs; output passes the schema checker in tests). The report's Article Schema issue links to it.
  - [ ] Next tool candidates from GSC queries ("aeo score checker", "aeo tools", "aeo keyword tracker"): sitemap checker (parse sitemap.xml, lastmod, robots reference), meta tag / Open Graph preview checker, Article schema generator. Check /tools impressions in the GSC Overview first.
  - [x] `/tools` index page
  - [x] (2026-10-04) Traffic plan in `docs/GROWTH.md` and the first link-worthy asset: `/research/ai-readiness-study` (85 well-known sites; script `scripts/ai-readiness-study.mjs`, data `data/ai-readiness-study.json`). Badge shipped (`/tools/ai-readiness-badge`). Next: opt-in shareable report pages, study v2 with change over time, platform landing pages.
  - [x] (2026-10-04) Report "Fix Pack": generated robots.txt, Organization schema, llms.txt starter and head tags from the scan (full-report viewers). Zip download shipped. Article/FAQ prefill skipped on purpose (author and dates unknown).
  - [x] (market research 2026-10-04, see docs/RESEARCH.md) Reposition homepage/tools copy and metadata from "AEO" jargon toward "AI SEO / AI visibility" (keep AEO as secondary); no claims change.
  - [ ] Free AI brand-mention check (is my brand named in AI answers for 3 prompts): the biggest query family, but costs LLM calls. Blocked on owner: Perplexity/Gemini keys and budget (see Owner actions).
  - [ ] Affiliate slots (Semrush, HubSpot) on tool/blog pages with disclosure component. Blocked on owner: program sign-up IDs.
  - [x] Public "AI SEO audit" landing page (`/ai-seo-audit`) for the scanner aimed at the "ai seo audit / website audit for ai" queries.
  - [x] Content extractability tool at `/tools/content-extractability` (heading-opening passage analysis, 20 per month per client/IP, no AI cost)
  - [ ] Weigh a 26th "citable facts" check against the "25 checks" copy churn (docs/RESEARCH.md)
  - [ ] Before building more tools: read the GSC Overview (now available) to see which tools earn impressions. Candidates next: per-engine tips in the report (needs a primary source), a 26th "citable facts" check.
  - [x] Free llms.txt generator tool at `/tools/llms-txt-generator` (homepage + sitemap pages,
    ranked and grouped; 10 per month per client/IP; SSRF-safe fetches). Funnels to the scanner.
- UI/UX: polish the scan flow, report, dashboard and marketing pages; mobile first; measure with
  Lighthouse and fix regressions.
- Blog: up to 2 useful posts per weekend from `content/topical-map.json` and research.
  - [x] 2026-10-03: `technical-aeo-guide` (technical pillar hub), `robots-txt-ai-crawlers`
  - [x] 2026-10-05: `how-to-get-cited-by-chatgpt` hub published (redirect removed)
  - [ ] Next: `measure-ai-search-traffic` (pillar hubs already linked from published posts; temporary redirects in `next.config.ts` until written - remove the redirect when publishing), `ai-crawlers-list`, `llms-txt-guide`
- Research: weekly scan of AI search changes and competitor tools; update `docs/RESEARCH.md`.
- Search Console driven work (historical engineering decisions; performance details are private):
  - [x] (2026-10-04) Improve the existing best-checker guide with a direct answer, a contemporary title and the accurate 25-check count; update homepage metadata. Historical private query metrics were removed on 6 December 2026. Reassess outcomes through an authorized private channel.
  - [x] (2026-10-12) Published `/blog/aeo-checklist` with 25 scanner-aligned checks, tool links and FAQ; linked it from /ai-seo-audit. The earlier missing destination was fixed and is guarded by tests/blog-links.test.ts. Historical private query/page details were removed; verify outcomes privately.
  - [ ] Reassess the historical October discovery decisions using fresh private property totals and query/page evidence, with consistent windows and intent/device filters. The old public performance snapshot was removed on 6 December 2026; historical Git/PR/log copies remain a separate cleanup scope.
  - [ ] Reassess existing schema, sitemap and metadata tools before further expansion. Keep numeric search evidence, query-to-page rows and geographic/device breakdowns out of public notes. A prior snapshot does not demonstrate current rank or release impact.
  - [x] (2026-10-12) Tool-page SEO pass for schema-checker, sitemap-checker, meta-tag-checker: query-matched titles and H1 ("JSON-LD checker", "Validate sitemap.xml", "title, description and OG tags"), a FAQ answering the exact query ("how do I check ...") on each, and contextual links from the technical AEO guide. Re-check positions in the GSC Overview in 2-3 weeks.
  - [x] (2026-10-12) `on-publish` diffed only the last commit, so a multi-commit push skipped IndexNow and the sitemap resubmit; now diffs the whole push and has a `workflow_dispatch` with a `slugs` input.
  - [ ] Read the GSC Overview for /tools impressions before deciding the next tool or blog hub; re-run weekly (the feedback workflow runs Tuesdays 05:00 UTC).

  - [ ] Re-verify the claims on all four `/vs/*` pages (prices, free trial, features) against each competitor's public pricing page, then bump the "last checked" month in `ComparisonPageClient.tsx`. Last full check: Profound 2026-10-04; others rely on the 2026-10-03 research notes
- Maintenance: dependency updates (minor/patch weekly, majors with care), `npm audit`, runtime errors.

---

## Owner actions (need dashboard/credential access Claude does not have)

- TRAFFIC (docs/GROWTH.md): post the study and tools on Show HN / Reddit / Product Hunt / directories using the drafts there, ask the authors of "best AEO tools" roundups for inclusion, request indexing in Search Console, consider Vercel Pro.

- DEPLOYMENT LIMIT (2026-10-04): Vercel rate limited deployments ("retry in 24 hours") after about
  100 deployments in a day on the Hobby plan, so `main` was ahead of production until the limit
  lifted. Claude now batches pushes and `vercel.json` turns off previews for `claude/*` branches.
  If weekend sessions keep hitting the limit, upgrade the Vercel plan (Pro has no daily cap) or
  tell Claude to push even less often.

- MONETIZATION (market research 2026-10-04): to earn without many paying users, sign up for the Semrush
  (BrandLinker/PartnerStack) and HubSpot affiliate programs and give Claude the tracking links via env vars;
  approve a privacy-policy update for an email digest; provide `PERPLEXITY_API_KEY`/`GEMINI_API_KEY`
  and a monthly budget for a free brand-mention check. Ads only once traffic justifies it.

- DECISION NEEDED (marketing claim accuracy): the homepage stats bar says "5,700+ scans run", while
  `/api/stats` reports 977, and that already includes a hard-coded +500 (`app/api/stats/route.ts`).
  If scans from before reports were persisted justify a higher number, record the real figure;
  otherwise Claude recommends showing the real count and removing the +500.

- OWNER DECIDED 2026-10-12 ("whatever you think is best"): follow the recommendation below (Pro 10 prompts weekly on 2 engines, Agency 50, Free 3-prompt sample). `GEMINI_API_KEY` and `PERPLEXITY_API_KEY` are now set in Vercel production (sensitive); `AI_VISIBILITY_ENABLED` was already set. Building: weekly runs and plan placement are the open Phase 4 items. Original note: AI Visibility Tracker placement. Claude recommends: Pro =
  10 prompts tracked weekly on 2 engines, Agency = 50 prompts, Free = one-off 3-prompt sample on
  the report as an upgrade hook. Cost ~ $1 per tracked brand per month (docs/RESEARCH.md).
  To try it now as admin: set `AI_VISIBILITY_ENABLED=true` plus `PERPLEXITY_API_KEY` and/or
  `GEMINI_API_KEY` in Vercel, then POST /api/ai-visibility.

- DONE 2026-10-12 (owner decided: "do whatever you think is best"): Free users may now monitor 1 URL (server gate removed on add/edit/delete; cap stays 1; manual "scan now" stays Pro, Free gets the weekly cron email). Was: the pricing page lists "1 monitored URL" for Free
  (`PLAN_LIMITS.free.monitorUrls`), but `/api/monitor` rejects all Free users ("Monitor requires a
  Pro plan"). Either let Free monitor 1 URL (server change) or remove it from the Free plan copy.
  Claude recommends allowing 1 monitored URL on Free: it matches what is advertised and drives retention.

- Rotate or delete the test accounts whose passwords were committed in `AUDIT.md` (still in git history)
- Set `CRON_SECRET`, `RESEND_API_KEY`, `INTERNAL_API_SECRET` in Vercel
- Run new migrations in `supabase/migrations/` against production (Supabase SQL editor), in order:
  `20261003_drop_public_compare_runs_policy.sql`, `20261003_atomic_scan_usage.sql`, `20261003_limit_email.sql`,
  `20261004_ai_visibility_runs.sql` (only needed once the AI tracker is enabled)
- RESOLVED 2026-10-04: Google Search Console automation works again (new service account, secrets `GSC_CLIENT_EMAIL` / `GSC_PRIVATE_KEY`, variable `GSC_SITE_URL`). The legacy `GSC Feedback Loop` public publisher is retired as of 27 October; do not re-enable its writes/issues. Earlier public history/issues may retain metrics and require separately reviewed cleanup. As of 30 November, the legacy Overview workflow checks read-only connectivity only. Retrieve analytics through an authorized private channel; public Actions logs are not private.
- Optional: AI cover images stopped working (Hugging Face no longer serves FLUX.1-schnell via the
  free `hf-inference` provider). Covers now fall back to branded images automatically. To get AI
  illustrations back, add Hugging Face inference credits (the script tries provider "auto" first).
- Export the production schema so Claude can write the base migration and use `webhook_events`:
  `npx supabase db dump --schema-only > supabase/schema.sql` (or Supabase dashboard > Database > Schema), then commit it
- In Lemon Squeezy, make sure the webhook subscribes to: `order_created`, `order_refunded`, `subscription_created`, `subscription_updated`, `subscription_cancelled`, `subscription_resumed`, `subscription_expired`, `subscription_payment_failed`

- [x] (2026-10-26) Content-map consistency: reconcile the legacy best-tools pillar with the canonical comparison guide so the site-wide content-link checker does not demand a link that redirects back to the same page. Preserve existing URLs and verify generator slots before changing the map.

- [x] (2026-10-25, A17 measurement) Extend the existing read-only GSC Overview with bounded targeted query/page retrieval, complete JSON labels, finalized Web/Pacific dates, explicit coverage and error status. Verify actual post-merge output before interpreting query/page evidence; do not commit raw analytics.
- [ ] Review targeted Overview pairs for the priority guides, then compare the first complete post-change window against matching filters/dates. Verify country/device segments before narrower ranking claims.

- [x] (2026-10-25, services S01/S03) Ship the scoped implementation page, service contact mode, canonical discovery, updated shared CTA and one report placement; keep scanner access, pricing and report rights intact.
- [~] (services S02) Validate and confirm service leads through the current private contact store with mocked receipt/error coverage and live schema metadata inspection. Real authorized production enquiry/readback, notification delivery and owner review acceptance remain unverified; do not send unsolicited tests.
- [~] Services S04 discovery is shipped; S05 app events are implemented but destination/consent/receipt acceptance and S06 qualified-enquiry/delivery review remain open. Do not infer conversions from a data-layer queue or GTM presence.

- [x] (2026-10-25, owner request, S04) Repair public mobile navigation and tablet breakpoint gap; add shared header/footer service links and contextual homepage/pricing CTAs. Add scoped USD service starting prices with proposal confirmation. Software plans remain unchanged. Verify browser artifacts and deployed output before live acceptance; S02/S05/S06 remain open.

- [x] (2026-10-26, A13) Validate bounded AI insight output before persistence; reject raw malformed response fallback while preserving deterministic scan completion and schema grounding. Provenance, prompt isolation and provider spend controls remain open.

- [x] (2026-10-26, A11/A13) Bound all AI prompt fields and final serialized size; frame page/context as untrusted JSON. Validate invalid configuration and encoded expansion with provider-skipping scan regression. Provider-role separation/live adversarial testing remain open.

- [x] (2026-10-26, A13) Reuse validated AI insights for exact prompt evidence within the bounded process-local cooldown; preserve per-scan persistence/usage and avoid stale/mutated cache values. Distributed budgets, provenance and live-provider acceptance remain open.

- [x] (2026-10-26, A17 crawl health) Apply existing private/account/API crawl exclusions to every named AI crawler group; verify public sitemap URLs remain allowed. Robots directives are not access control or proof of indexing.

- [x] (2026-10-26, owner-approved services revision) Repackage services as $499 Fixes Sprint, $1,499 Foundation and $999/month Ongoing Optimization with 4/12/8-hour allowances, clear Foundation recommendation and aligned enquiry labels. Preserve software rights and proposal-only intake; verify browser artifacts before merge.

Owner update 26 October: approved a deliverable-led service page inspired by Brickell Digital. Public packages describe outputs instead of hours: sprint up to 3 fixes; Foundation review and coordinated work on up to 3 existing pages; ongoing monthly plan up to 2 existing-page improvements. One review round, explicit proposal boundaries and custom scope for templates/integrations/new pages. Prices remain $499/$1,499/$999 monthly. Internal planning must validate effort before quoting. Page now explains buyer questions, retrieval/entity/content work, implementation evidence and measured discovery separately from observed AI citations. No new monitoring capability or outcome guarantee.

- [x] (2026-10-26, A13) Separate application instructions and untrusted evidence through native provider roles; verify all provider payloads in CI. Live adversarial acceptance remains open.

- [x] (2026-10-26, A13) Bound simultaneous scan AI generation chains per process; preserve cached results and local fallback under saturation. Distributed budgets remain open.

## Machine-readable discovery accuracy (26 October)

Corrected llms.txt to describe 25 deterministic readiness checks, optional generated recommendations and unavailable-aware lab performance rather than a real-user Core Web Vitals or observed AI inclusion assessment. Separate crawler categories, link canonical implementation services, exclude redirected blog slugs and clarify that the file does not control indexing/access. Regression compares listed blog URLs with canonical sitemap entries. No scoring, rights, prices or publication dates changed; this is descriptive/discovery hygiene, not proof that an AI system consumes the file or cites the site. Full audit and organic/conversion measurement remain open.

- [x] (2026-10-26, A13 partial) Store server-controlled recommendation provider/requested-model/reported-model/time metadata with validated insights; retain original time on reuse. Report display and live-provider acceptance remain open.


## Recommendation source display (27 October)

Screen and printable reports now distinguish generated guidance with rule-based checks, local rule-based guidance when insights are absent, and saved/illustrative analyses with unknown provenance. Show original UTC generation time, requested versus provider-reported model and explicit model-verification limits; never substitute scan time or infer old providers. The note clarifies that readiness interpretation is not an observed AI answer/citation. Shared preview redaction and scores remain unchanged. Regression and isolated browser checks cover all three states at desktop/mobile widths and printed output. A13 live-provider acceptance, distributed budgets and the full audit remain unfinished; production enquiry/email/analytics acceptance and post-release growth attribution are still open.


## Checkout provider response boundary (27 October)

Bound hosted-checkout response bodies to 64 KiB and keep a 15-second provider deadline active through body consumption; propagate caller cancellation and cancel rejected bodies. Reject malformed envelopes and validate checkout destinations on both server and client as bounded HTTPS URLs on the exact lemonsqueezy.com host or its subdomains, without credentials or nondefault ports. The old suffix-only check accepted lookalike domains. Preserve signed path/query text, existing account/variant/return payloads, prices and rights. Disable provider redirects and remove raw provider-body/error logging. No automatic retry, real checkout, payment or activation acceptance is claimed. Regression coverage includes stalled headers/body, cancellation, unsafe destinations, malformed/oversized output and redacted errors. A11/A12 remain partial: activation/return recovery and live payment acceptance are still open. Growth assessment: available GSC evidence remains pre-release; existing discovery fixes do not justify repeated titles or guides without new evidence.


## Application funnel signals (27 October)

Read-only inspection of the published GTM resource found a GA4 destination and click-text tags, but no rules for scan completion or confirmed saved-service leads. Added bounded, allowlisted data-layer events for scanner dispatch/completion and shared service CTA/form-start/save outcomes. No URLs, report tokens, identity, messages or raw context are included; no new storage/vendor/direct analytics transport. Saved events follow literal successful storage responses, with component-lifetime guards; failed scans do not emit completion. Existing scanner/report rights and form behavior remain. See [FUNNEL-MEASUREMENT.md](FUNNEL-MEASUREMENT.md) for the exact contract and remaining GTM consent/routing/GA4-receipt acceptance. Published configuration is not proof of receipt or conversion counts; GTM editing/GA4 reporting tools are unavailable. S05/A15 instrumentation is partial, with destination acceptance blocked; S02/S06 and the full audit remain open. Available GSC data still predates releases; no title/content rewrite or ranking/AI-inclusion gain is claimed.

- [x] (2026-10-27, A15/A17 privacy) Retire scheduled public GSC metric commits/issues; make legacy caller inert and replace tracked reports with privacy notices. Private Overview remains available; historical exposure cleanup is separate.


## Daily growth and security decision - 18 November 2026

Fresh authorized HYPD retrieval compared finalized Web data for 19 October-15 November with 21 September-18 October. Property totals were queried separately from page/query evidence; device/country and daily trends were inspected without treating small samples or average-position mixing as release attribution. Private rows and metrics remain outside this repository. Confirmed demand on the existing schema utility justified preparing explicit validation-coverage states, but a fresh production build exposed known Next.js advisories, so the framework security patch is today's production priority. Keep schema work as a separate reviewable draft; do not duplicate yesterday's FAQ tool release or churn guide titles.

The latest 16 November Content Draft run (43897005212) skipped generation because no unpublished topic met its evidence threshold. That successful run did not test Anthropic auth, so Issue #88 remains unresolved. No secret edits, provider calls, schedule changes or new automated content work. Next review: final deployed patch health, prepared schema coverage/browser review, and comparable organic page/query evidence once enough finalized post-change data exists. Full audit and actual conversion/delivery acceptance remain unfinished.


- [x] (A11/A17, PR #91) Explicit schema-checker field coverage: unsupported types remain unassessed; prototype-named types do not invent parse failures. Extracted top-level/@graph scope and nested limits are visible; desktop/mobile result, retry and FAQ control checks gate release. Reuse the existing page, without a new keyword page or title churn.


## Daily growth/product review - 19 November 2026

Main CI, uptime and GitHub Vercel status were healthy on the security-patched base. Continue the existing PR #91 claim rather than opening overlapping schema work. Fresh authorized HYPD final-Web evidence across consecutive equal 28-day windows, property totals, page/query comparisons, daily trends and country/device segments supports improving the existing schema tool's accuracy. Keep private rows and metrics outside the repository; query anonymization, mixed average positions and small click counts limit conclusions. No causal release attribution is established.

Resolve the draft review by explicitly labelling extracted top-level/@graph type coverage and checking mobile character bounds plus native-resolution captures. Existing FAQ tool and guide releases are not repeated. The latest inspected Content Draft success skipped generation, so no provider-auth fix is inferred from it; do not rerun paid generation or alter secrets. Next measurement: compare matching finalized post-release schema-page/query windows, separating FAQ intent and device mix, once enough data exists. Actual analytics routing/consent/receipt and service notification acceptance remain open; full audit unfinished.


- [x] (A11/A17, 20 November) Correct the existing meta checker's first-robots-tag false pass. Inspect repeated generic and Googlebot HTML directives, explain unverified header/crawl/indexing boundaries, preserve shared scanner grading and verify mobile results/retries. Fresh private page/query evidence supports this existing utility; no new keyword page.


## Daily growth/product decision - 20 November 2026

Current main, CI/uptime and Vercel were healthy; PR #91 is merged and its claim released. Fresh authorized HYPD finalized Web evidence for 21 October-17 November versus 23 September-20 October includes independent property totals, query/page comparisons, daily alerts, country/device and filtered meta-page queries. Confirmed relevant demand supports fixing the existing meta tool's first-tag-only robots finding, rather than repeating schema work or adding a competing page. Keep all raw rows/metrics private; tiny click samples, anonymization and average-position mix prevent release attribution. The available end date is before this release and before the schema release.

Combine repeated generic/Googlebot HTML directives and state the noindex-specific finding without promising indexability or AI visibility. Preserve scanner grades, field thresholds and fetching/quota; no HTTP-header/crawl verification is added. Verify result/retry/previews on desktop and mobile, then same-SHA production health. Search Console's meta-page inspection is an older crawl snapshot; the processed sitemap has no reported errors/warnings, not proof every URL is indexed.

The 19 November Content Draft run (44556610139, job 135674247878) succeeded with generation skipped again; Issue #88 provider-auth acceptance remains unresolved. No paid generation rerun or secret changes. Next meaningful check: meta-page/query clicks and CTR in matching finalized post-release windows, with device/intent mix considered; preview and noindex correctness are not ranking gains. Actual conversion routing/consent/receipt, service delivery and full audit remain open.


- [x] (A11/A17, 21 November) Correct sitemap index analysis: enforce per-file entry limits without treating child totals as a single file, expose selected/parsed/listed coverage, and qualify partial/legacy results. Preserve fetch caps/quota/scanner scoring; verify actual route and mobile states against protocol-backed fixtures.


## Daily growth/product decision - 21 November 2026

Main CI, uptime and Vercel were healthy; recent schema/meta releases and claim branches were reviewed rather than duplicated. Fresh private HYPD finalized Web totals, page/query comparisons, country/device and daily alerts cover 22 October-18 November versus 24 September-21 October. Paired sitemap-page queries confirm relevant existing utility intent. The highest justified available task is a demonstrated diagnostic error: an index's combined child URLs were incorrectly tested against one file's 50,000-URL limit, while the result headline obscured the five-child sample. No raw rows or performance metrics enter the public repository; anonymization, tiny click samples and mixed positions prevent release attribution.

Apply the protocol limit separately to each URL file and to the index's child-entry count, while retaining non-limit aggregate diagnostics. Show listed/selected/parsed child entries, scoped totals, partial/failed/legacy caution and neutral parsed-child rows. Parsing is not a validation pass, full XML schema validation, indexing coverage or AI citation evidence. Keep current fetch/byte/child/spot-check/concurrency/time/quota limits and scanner scoring. Actual malformed-XML validation, richer fetch outcomes/provenance and broader crawler acceptance remain separate work.

The latest 19 November Content Draft success still skipped generation; Issue #88 provider authentication remains unverified. No paid rerun, secret, service/billing/auth/data change. Next measurement: matching finalized sitemap-page/query clicks/CTR after enough post-release data, with intent/device mix considered. Production delivery/analytics acceptance, durable recovery/budgets and the full audit remain open.

Visual verification lesson: the preview appeared clipped, but OCR and re-encoded crops confirmed complete text in the original PNGs, including the first artifact. Inspect original pixels with an independent renderer/OCR before changing application code for a suspected image-preview defect. All unproven result-remount/page-transform changes were removed; no global CSS change is retained.


## Daily growth and product review: 22 November 2026

- [x] (A11/A17) Reject impossible sitemap lastmod dates instead of silently normalizing them; preserve valid date granularities/timezones, exclude invalid dates from timestamp diagnostics, and cover the real API warning plus desktop/mobile UI. Release acceptance requires green exact-head CI/artifact review and same-SHA production verification.

Main CI, recent uptime and Vercel are healthy. Recent PRs and all claim-branch listings were inspected; the index-coverage release is complete and remains separate. Fresh private finalized Web totals, page/query comparisons, daily alerts and country/device evidence cover 23 October-19 November versus 25 September-22 October. Relevant sitemap-page query intent supports improving the existing checker. No raw metrics/queries enter public docs; tiny samples, anonymization and mixed positions prevent attribution. No new page/title churn.

The selected defect is independently reproduced: native date parsing accepts non-leap February 29 and April 31 by rolling them into the next month. Validate written fields first and retain existing warning semantics. The tool still cannot confirm real modification dates or full XML/index coverage. Next measurement: comparable finalized post-release sitemap/meta/schema page-query CTR/clicks with intent/device mix after enough data exists. Latest Content Draft success still skipped generation; Issue #88 remains unresolved without provider acceptance. Production delivery/analytics, durable budgets/recovery and the full audit remain open.


## Daily growth and product decision: 23 November 2026

- [x] (A17) Help existing FAQ-checker visitors interpret and repair results: valid worked JSON-LD with matching visible Q&A, source/field limits, result-specific next steps and generator/official validator/scanner journey. Preserve the recent title/canonical and parser/API; require full checks, desktop/mobile captures and same-SHA public verification.

Main CI/uptime and Vercel are healthy. Open PRs and all claim listings were reviewed; no overlapping active FAQ page-content work found. Fresh private finalized Web totals, query/page comparisons, country/device and daily alerts cover 24 October-20 November versus 26 September-23 October. Targeted existing FAQ-page queries show relevant checker/testing intent. Recent schema/meta/sitemap fixes and ChatGPT/content-cluster work are not repeated; no new generic page or title churn. Reporting lag, anonymous queries, small click counts and average-position mix prevent causal attribution; no private metrics enter public docs.

Next measure matching finalized FAQ-page/query clicks/CTR and the scanner journey where actual analytics receipts become available, considering intent/device mix. The latest inspected Content Draft success (19 November) skipped generation; no new Monday run was available at the initial inspection. Do not force paid generation or infer provider-auth recovery. Issue #88, real conversion/delivery acceptance and the full audit remain open.


## Daily growth and product decision: 24 November 2026

- [x] (A17) Address demonstrated article-review/page-level findings intent on the existing best-checker guide: source-backed review workflow, illustrative finding-to-action examples, scanner/sample journey and accurate organization authorship. Preserve title/slug/original date, avoid new vendor/price claims, and gate release on full checks plus same-SHA public verification.

Main CI, recent uptime and Vercel are healthy; current main, recent PRs and all claim listings were reviewed. Fresh private finalized Web totals, query/page comparisons, country/device and daily alerts cover 25 October-21 November versus 27 September-24 October. Targeted best-guide queries support AI-drafted article review and page-level evidence intent; do not assume the page-wide average position describes the exact best-checker query. Schema remains the largest-impression utility, but its recent fixes and yesterday's FAQ content release are not repeated. Query anonymization, small samples and average-position mix prevent attribution; no private rows/metrics enter this repository.

Monday Content Draft run 45232352455 succeeded with generation, link lint and PR creation skipped; Issue #88 still lacks provider acceptance. Do not force paid generation or change secrets. Next: compare matching finalized guide/query clicks and CTR after the content update, considering intent/device mix, plus scanner completions where analytics receipt is available. Full audit, delivery/analytics and durable recovery/budget work remain open.


## Daily growth and product decision: 25 November 2026

- [x] (A17) Make existing schema-checker findings actionable with server-derived JSON-LD block and bounded JSON Pointer locations, including duplicate types, array/@graph, FAQ, root and legacy/deep-unknown states. Preserve parser findings/coverage, titles/canonicals and scanner/quota behavior. Gate release on full checks, source-resolution regressions, desktop/mobile captures and same-SHA production verification.

Main CI, uptime, publication notifications and Vercel are healthy. Recent PRs and all claim listings were reviewed; yesterday's guide refresh and recent FAQ/schema coverage work are not duplicated. Fresh private finalized Web totals, query/page comparisons, country/device and daily alerts cover 26 October-22 November versus 28 September-25 October. Targeted current/prior schema-page queries confirm relevant inspection/testing intent. Prioritize the largest-impression utility's repair journey: a finding currently lacks the script/node location needed to distinguish duplicate declarations. No new page, title churn or raw private metrics; anonymization, tiny click samples and query/position mix prevent attribution.

Next: matching finalized schema-page/query clicks/CTR and scanner outcomes where actual analytics receipts are available. Source locations are inspection evidence, not full schema validity, visible-content agreement or observed AI inclusion. Monday Content Draft remains a skipped-generation success; Issue #88 provider acceptance, delivery/analytics and the full audit remain open.

## Daily growth and product decision: 26 November 2026

- [x] (A17) Correct the existing product-recommendations guide's unsupported schema/citation/eligibility claims and add a sourced product-data workflow, original illustrative Product/Organization example and separate readiness/observed-answer checks. Preserve original publication/title/slug; require actual example/metadata regressions, full CI/browser review and same-SHA production acceptance.

Main CI, uptime and Vercel are healthy; recent PRs and all claim listings were inspected. Fresh private finalized Web totals, page/query comparisons, daily alerts and country/device data cover 27 October-23 November versus 29 September-26 October. A targeted query-to-page check confirms relevant product-schema intent on the existing guide. Its unsupported recommendation mechanism, paid-placement and scanner/monitor claims make a substantive accuracy refresh more useful than another generic post or repeating recent schema/FAQ edits. No raw metrics/queries enter public files; small samples, anonymization and changing intent/device/position mix prevent release attribution. Content Draft's latest inspected success skipped generation; do not force provider use or infer Issue #88 resolved. Actual conversion/delivery acceptance and full audit remain open.

## Daily growth and product decision: 27 November 2026

- [x] (A17) Make existing crawler-checker findings actionable with a sourced, inert search-versus-training policy example, expected public/private-path outcomes and allowed/disallowed/unavailable next steps. Preserve title/canonical, parser/API/fetch/quotas and production robots policy; require real-parser sample tests, full browser/build gates and same-SHA production verification.

Main CI, uptime and Vercel are healthy. Recent PRs and all claim listings were inspected; yesterday's product guide and recent schema/FAQ work are not repeated. Fresh private finalized Web totals, page/query comparisons, daily alerts and country/device data cover 28 October-24 November versus 30 September-27 October. Paired crawler-page queries confirm relevant checker and GPTBot intent. Prioritize this existing page's gap between a rule result and a verified action, not a competing generic post. Tiny click samples, anonymization, query/country/device mix and reporting lag prevent causal ranking claims; raw rows/metrics stay private. Thursday Content Draft run 45861304471 succeeded with generation/lint/PR skipped, so Issue #88 still lacks provider acceptance. No forced paid generation, secret changes or production submissions. Full audit and actual delivery/conversion acceptance remain open.

## Daily growth and product decision: 28 November 2026

- [x] (A06/A17) Preserve fetched-destination evidence in the shared meta/Open Graph tool, use that destination for canonical checks and preview host labels, and explicitly label source-unknown older responses. Preserve the requested URL and existing request/fetch/quota/scanner contracts. Require actual-route redirect regressions, full CI/browser/capture gates and same-SHA deployment verification.

Main CI/uptime/Vercel are healthy and production dependency audit reports zero vulnerabilities; broader dev-tool advisories remain separate. Current main, recent/open PRs and all claim listings were reviewed. Fresh private finalized Web totals, page/query comparisons, daily/country/device evidence cover 29 October-25 November versus 1-28 October. Targeted meta-page queries confirm relevant existing checker intent. A concrete defect outweighs another generic content edit: the tool discards the safe fetcher's final URL, so cross-host redirects can cause false canonical warnings and wrong preview host labels. No raw metrics/queries or causal ranking/AI-inclusion claims. Recent guide/crawler/FAQ work is not repeated. Relative image/base-element resolution, real social-platform rendering, production conversion/delivery acceptance and full audit remain open. Thursday Content Draft still skipped generation; Issue #88 provider acceptance is unverified without a paid rerun or credential changes.

## Daily growth and product decision: 29 November 2026

- [x] (A17) Refresh the existing schema markup guide with a real-parser-verified block/pointer repair example, coverage/state-to-action table, truthful graph limits and current Google FAQ retirement guidance. Preserve original publication/title/URL and align visible/structured FAQs; require full local/browser/build and same-SHA deployment checks.

Main CI, uptime and Vercel are healthy; production dependency audit is checked separately. All claim listings and recent/open PRs were inspected. New #101 roadmap hygiene and #102 Page Title content remain untouched; do not duplicate them. Fresh private finalized Web totals, page/query comparisons, daily and country/device evidence cover 30 October-26 November versus 2-29 October. Targeted existing schema-guide queries support checking/validation/cleanup intent; improve its outdated advice and missing actionable example instead of a competing page or recent-title churn. Inspection is historical (17 November crawl), sitemap processing has no errors/warnings, and neither proves this release indexed. Raw rows/metrics stay private; small samples, anonymization, position/query/device/country mix and lag prevent causal claims. Latest Thursday Content Draft skipped generation/lint/PR; Issue #88 provider acceptance remains unverified. No paid rerun, secret changes or production submissions. Full audit and actual delivery/conversion acceptance remain open.

## Daily growth and product decision: 30 November 2026

- [x] (A15/A17) Stop the legacy Overview from printing raw analytics to public Actions logs; retain a bounded read-only connectivity check with fixed redacted success/failure messages, real-entrypoint privacy regressions and same-SHA release acceptance. Supersedes older directions to retrieve private metrics through Overview logs.
- [ ] Measurement blocked: select the authorized Search Console property in HYPD again. Today init/list returned no selected sites. No local credentials are available, and public workflow logs are not a private analytics delivery channel. Restore private access before refreshing finalized totals, query/page comparisons and segments.

Current main CI, uptime and GitHub Vercel status are healthy. All claim listings and recent/open PRs were checked; #101/#102 and the recent schema-guide release are independent and untouched. Latest available Content Draft remains the Thursday run that skipped generation/lint/PR; no fresh Monday run in the inspected collection. Issue #88 remains open and provider acceptance unproven; no forced generation or secret edits. Fresh 31 October-27 November versus 3-30 October measurement is unavailable, so no trend or title/content decision uses an invented refresh. Prioritize the demonstrated public-log privacy defect instead. Raw data/credentials are not added to files, logs or artifacts. Historical exposure cleanup and actual delivery/analytics acceptance remain separate; full audit remains unfinished.


## Daily growth and product decision: 1 December 2026

- [x] (A17) Add a bounded browser-local pasted JSON-LD repair/retest/download workflow to the existing schema and FAQ checker. Reuse the field-check core while keeping server HTML extraction, URL quota and remote behavior unchanged. No competing checker URL or title churn.

Current main CI, uptime and Vercel are healthy. Claim branches and open PRs #101/#102 are independent and preserved. Fresh Monday Content Draft succeeded with generation/lint/PR skipped; Issue #88 provider acceptance remains unverified. HYPD init/list still returns no selected properties, so the intended finalized Web 1-28 November versus 4-31 October comparison cannot be retrieved. Historical first-party schema intent supports product fit, not current global volume or a release gain. No raw analytics in public files/logs. Prioritize the owner's substantive schema toolkit direction: users can finish an unpublished-code task without uploading snippets or creating duplicate synonym pages. Input limits, unassessed types and context/nested/visible-content limits stay explicit. Pasted checks do not fetch or consume a URL check. Matching finalized nonbrand page/query clicks and CTR by intent/device, plus completed tasks only through verified analytics receipts, are the next measurement. Full audit, historical exposure cleanup and actual delivery/conversion acceptance remain open.


## Daily growth and product decision: 2 December 2026

- [x] (A17) Connect the existing FAQ, Article and Organization generators to an explicit browser-local editable review snapshot. Preserve HTML export, generator fields and open user edits; mark changed source fields, require explicit close/discard/reopen to refresh. Reuse the existing checker with URL mode hidden in embedded local reviews. No new page/title/canonical, request/storage channel, generator/checklist rules, quota or provider work.

Current main CI, uptime and Vercel are healthy. All 188 branches and recent/open PRs were inspected; #101/#102 remain independent and untouched. Fresh HYPD init/list still returns no selected properties, and local GSC credential presence is false. Intended finalized Web 2-29 November versus 5 October-1 November analytics were not retrieved. Public connectivity logs are not a private data channel. Latest Monday Content Draft skipped generation/lint/PR; Issue #88 provider acceptance remains unverified. No paid rerun, key edit or guessed demand volumes. Current primary competitor pages show generation and checking as a combined task, which is product-shape evidence rather than proof of traffic size. Complete the existing create/review/repair path before publishing another type page. Measure matching finalized nonbrand intent/device clicks and task outcomes only with actual analytics receipts. Full audit, historical exposure cleanup and delivery/conversion acceptance remain open.


## Daily growth and product decision: 3 December 2026

- [x] (A01) Update only the production transitive ws lock entry from 8.22.0 to 8.23.1 within Supabase realtime's existing range, addressing GHSA-37g9-w4hg-h9qr. Retain normal transport behavior and verify default client automatic-pong bounds with a tiny loopback regression. No application/auth/payment/rights/provider configuration change.

Main CI and Vercel are healthy; all 189 branches, open/recent PRs and the Content Draft collection were inspected. #101/#102 and shipped #105/#106 remain untouched. A fresh production audit found one high ws advisory; the narrow update returns the production audit to zero. This is package remediation, not evidence of an exploit or complete security acceptance. Historical dev-tool advisories and the full audit remain separate. Primary maintainer/advisory and current Product/Offer/platform sources were reviewed. Generic product-schema generation is already offered by competitors and supported by native platform workflows; there is no justified traffic-volume or differentiation claim for another basic page today. Defer expansion while shipping the concrete dependency fix. Future acquisition research should test visible-fact/offer consistency and platform duplicate/stale-markup repair as hypotheses on the existing checker, with real demand evidence before a new canonical task page.

HYPD init/list still returns no selected sites; local credentials are absent. Intended finalized Web 3-30 November versus 6 October-2 November comparison was not retrieved. Public read-only connectivity logs omit analytics and cannot supply private metrics. No volumes, fresh rankings or release gains are invented. Latest available Monday Content Draft skipped generation/lint/PR; no fresh Thursday run in the initial collection. Issue #88 provider acceptance is still unverified; no paid rerun, secret edits or outreach. Next measurable growth check remains comparable private nonbrand page/query clicks/CTR by intent/device and verified task/conversion receipts. Full audit, historical exposure cleanup and actual delivery/analytics acceptance remain open.


## Daily growth and product decision: 4 December 2026

- [x] Add original runnable broken/repaired JSON-LD cases to the existing canonical schema checker: syntax, FAQ answer and graph coverage. Preserve edits until explicit replacement, reuse local check/edit/retest/export, keep examples inert and unsupported neighbors unassessed. No new synonym page, checker rules, URL-fetch behavior, API/quota or generator change.
- [~] Measure finalized nonbrand schema/FAQ intent and device page-query clicks/CTR and actual completed tasks only through verified private analytics. Fresh HYPD init/list has connected sites but none selected; local read-only credentials are absent. Intended finalized Web 4 November-1 December versus 7 October-3 November is unavailable, not zero. Restore property selection; public connectivity logs are not an analytics channel.
- [ ] Validate a distinct new generator or platform repair task with fresh demand/task evidence before adding a page. This gallery improves an existing task and is not evidence of traffic growth. Full audit, historical exposure cleanup and provider/conversion acceptance remain open.


## Daily growth and product decision: 5 December 2026

- [x] Assess Product/Offer, LocalBusiness, SoftwareApplication and generic-generator opportunities against current primary sources, published competitor tasks and repository canonical coverage. Record the [opportunity map and entry conditions](SCHEMA-TOOLKIT-OPPORTUNITIES.md), including an executed local probe of existing nested-value limits.
- [ ] Hold new generator routes and further checker expansion until a distinct observed task and demand case are demonstrated. Current alternatives already cover basic generation and some prefill/repair workflows; no uniqueness, market-volume or traffic conclusion follows from the search snapshot. No public feature, title or scoring change is justified today.

Fresh HYPD init/list again has connected sites but none selected; local read-only GSC credentials are absent. Intended finalized Web 5 November-2 December versus 8 October-4 November is unavailable. Restore private property selection before comparable nonbrand intent/device page-query measurement. No public raw analytics or fabricated volumes. Latest Content Draft47283259390/job144873716413 succeeded with generation/lint/PR skipped; Issue88 acceptance remains unverified. Main CI/Vercel and fresh production audit are healthy. Open101/102 and shipped105-108 remain untouched. This cycle records a substantive research/no-expansion decision, not a traffic win. Full audit and actual delivery/conversion acceptance remain open.


## Daily growth and product decision: 6 December 2026

- [x] (A15/A17 privacy) Remove legacy numeric query/page/property performance snapshots from the current public project notes, retaining engineering outcomes. Add a bounded, sanitized CLI privacy check and synthetic-canary regressions to CI. No app, tool/checklist, scoring, quota, auth/payment, provider or customer-data change.
- [ ] Historical Git/PR/Actions/artifact/fork/cache exposure remains separate. Current-tree redaction and a limited format guard do not erase old copies or classify all private analytics. Do not rewrite main or delete history/logs without a separately authorized plan.

Production/CI/Vercel and fresh production dependency audit are healthy. Fresh HYPD init/list still has connected sites with none selected; local read-only GSC credentials are absent. Intended finalized Web 6 November-3 December versus 9 October-5 November was not retrieved. Restore private selection for comparable nonbrand intent/device page-query measurement; public connectivity logs discard analytics. Latest Content Draft47283259390/job144873716413 succeeded with generation/lint/PR skipped; Issue88 provider acceptance remains unverified. No paid rerun, secret changes or outreach. Active Page Title PR102 was inspected; its content and roadmap task-status line remain untouched. Hold new generators under the existing opportunity assessment rather than repeat yesterday's research or claim traffic gains. Full audit and actual delivery/conversion acceptance remain open.

## Daily growth and product decision: 7 December 2026

Priority: fix an independently reproduced Article generator defect while measurement remains blocked. Date.parse normalizes impossible calendar days and end-of-day 24:00 inputs, so the existing format-only check can generate misleading publication/modification strings. Validate written Gregorian month/day/leap-year and clock/offset components first; preserve valid date-only and timezone/fraction inputs exactly. Both publication and modification errors block output, copy/download and opening a new review through the existing readiness gate. This changes the generator only, not checker coverage or scanner grades. No new page/title/canonical, API/quota, dependency, auth/payment/provider or customer-data change. Retain the schema-market expansion gates; no traffic improvement claimed.

Fresh HYPD init/list has no selected property; no old identity reused. Local GSC credentials are absent. Intended finalized Web 7 November-4 December versus 10 October-6 November was not retrieved. Restore selection: https://app.hypd.ai/sources?select=search-console&utm_source=mcp&utm_content=none_selected . Public connectivity intentionally omits analytics. Latest available Content Draft 47283259390 succeeded with generation/lint/PR skipped; Issue88 provider acceptance remains unverified. No provider rerun or credential changes. Open PR101/102 and prior releases remain separate.

Validation: 1,287 tests in 114 files pass, including 34 added date/ordering/export cases; nine regressions fail the actual prior implementation. npm ci, five privacy tests, four selector tests, typecheck, lint (18 existing warnings), 19-file content links, production build and credential-free four-route HTTP preview pass. Local Chromium download failed, so exact-head CI supplies browser evidence. Desktop/mobile invalid-to-repaired export/review checks and same-SHA main smoke/Vercel plus independent public routes gate release. Next: retain correct exact dates, restore private finalized nonbrand intent/device page-query comparisons and verify completed-task/enquiry receipts before cluster expansion. Full audit and historical exposure cleanup remain unfinished.

## Daily growth and product decision: 8 December 2026

Priority: correct a demonstrated wrong-source image preview in the existing Meta/Open Graph tools. The client currently assigns the extracted raw og:image directly to an img src, so relative references resolve against AEOCheck rather than the fetched page. Preserve raw image evidence and the first returned base[href], resolve an illustrative HTTP(S) image using the fetched destination/base, and keep older source-less relative responses unavailable rather than guessing. Unsupported schemes and credential-bearing image URLs are not rendered. An image failure can recover on retry. Scanner grades, canonical/OG comparisons, fetch policy/server requests, quota and requested/fetched identities stay unchanged. No new route/title/canonical, dependency, auth/payment/provider or customer-data change.

Main CI, uptime, Vercel and fresh production dependency audit are healthy. All 194 branches and recent PRs were inspected; existing claims are released, PR101/102 remain independent. Fresh Monday Content Draft47896951755/job146902007027 succeeded with generation/lint/PR skipped, not proof Issue88 provider acceptance is fixed. Fresh HYPD init/list has connected sites but none selected, local read-only credentials are absent, and intended finalized Web 8 November-5 December versus 11 October-7 November was not retrieved. Restore selection: https://app.hypd.ai/sources?select=search-console&utm_source=mcp&utm_content=none_selected . No old property identity reused, private rows published, provider rerun, paid API or secret changes. Historical tool fit is context, not current demand or a release gain; retain the generator expansion gates.

Validation: npm ci, 1,310 tests in 115 files (23 added), five privacy tests, four selector tests, typecheck, lint (18 existing warnings), 19-file links and production build pass. Ten actual prior/current fixtures preserve every preexisting report value and grade; two added extraction cases fail the actual prior code. Local Chromium installation failed; CI supplies browser evidence. Real extraction/route/resolution regressions and both tools at desktop/mobile/320px cover redirect/directory/root/protocol/base, raw source, legacy unknown/absolute, unsupported/credential URLs, image failure and recovery, with intercepted synthetic images only. Current primary HTML/Open Graph references support source handling, not reproduction of a social platform. CSP/base-uri enforcement, rendered changes, DNS/image access and actual platform selection are not established by this preview. All test/type/lint/link/build/preview gates precede exact-head CI/browser review and merge; same-SHA main smoke/Vercel and independent public routes gate live acceptance. Next: restore private paired finalized nonbrand intent/device page-query comparisons and verified completed-task/enquiry receipts before expansion. Full audit, historical exposure cleanup and provider/conversion acceptance remain open.

## Daily growth and product decision: 9 December 2026

- [x] Implement private measurement delivery using the existing GitHub Actions read-only GSC service account. Add an opt-in request-branch collector that runs trusted main code, encrypts results to a temporary recipient public key before writing an artifact, and never logs plaintext analytics or credentials. Keep the recipient private key and decrypted report outside Git. Collect paired finalized 28-day property/query/page/device/country/trend and focused page-query evidence with explicit bounds/limits. No Google credential, scope, repository permission, application, quota, payment or provider change. HYPD is no longer the required path.
Release acceptance: verify the real encrypted workflow and private decryption before treating this as analytics delivery; record those receipts in the merged PR. Connectivity alone remains insufficient. Retain market expansion gates and measure the shipped cluster before choosing another feature/content release. No traffic gain claimed; full audit and historical exposure cleanup remain open.


## Daily acquisition decision: 10 December 2026

Fresh native read-only GSC evidence was collected through the encrypted Actions path for finalized Web 10 November-7 December versus 13 October-9 November. Request/collector commits, artifact digest and private decryption were verified. Ungrouped property totals, query/page/device/country-device tables, daily trends and four impression-led page-query/device breakdowns were reviewed privately. Bounds were not reached, which does not establish completeness. Query anonymization, small click samples and composition changes prevent causal release or fixed-rank claims. The FAQ click driver still needs its own targeted page-query/device coverage; current selection is impression-led. No private numeric analytics enter this repository.

Choose one existing-cluster acquisition item: expose the shipped local JSON-LD build/check/edit/retest/export task through the existing tools directory and align schema/FAQ metadata, application descriptions and llms.txt discovery with actual functionality. Add a linked three-step toolkit path to the existing generators, runnable repair gallery, focused FAQ checker, repair guide and official broader validator. Keep selected-field/context/nested/unsupported/search/citation limits visible. Preserve titles, H1s, canonicals and parser/API/quota behavior. No new page or generator; retain the [market gates](SCHEMA-TOOLKIT-OPPORTUNITIES.md). This is a discovery hypothesis, not measured growth or a promise that Google uses the supplied description.

Next measurement: matching finalized nonbrand schema/FAQ intent and device click/CTR evidence after enough post-release data exists, with verified tool-completion/enquiry receipts before claiming conversion effects. Include the highest-click page alongside impression leaders in the next focused collection. Avoid repeated title/description edits while this observation window develops. Current data predates this change and the 8 December image fix; the 7 December date fix has no mature post-release window.

Security triage: today's production audit reports moderate css-what advisories propagated through Cheerio/css-select and the declared Critters dependency; no high/critical findings. Official advisories concern untrusted selector parsing/serialization and CSS emission, not arbitrary HTML text alone. Inspected application Cheerio selector arguments are fixed strings/local constants; No direct application import of Critters was found in that source-only review. Correction, 12 December: enabled Next CSS postprocessing conditionally loads it; see [operations handover](OPERATIONS-HANDOVER.md). No exploit path established in this review. npm's suggested Cheerio/Critters major downgrades are not a safe automatic fix; compatible parent remediation and broader dependency review remain open. Do not describe the audit as zero or the full security audit as accepted. References: [selector parsing](https://github.com/advisories/GHSA-2xp8-p559-r942), [CSS emission](https://github.com/advisories/GHSA-4x64-245j-54h4), [serialization](https://github.com/advisories/GHSA-9j36-46c5-8qff).

Primary sources rechecked: [Google snippets](https://developers.google.com/search/docs/appearance/snippet), [structured-data introduction](https://developers.google.com/search/docs/appearance/structured-data/intro-structured-data), [Schema Markup Validator](https://validator.schema.org/). Snippets vary by query and may use page text; broader validation and search-feature eligibility remain separate. No competitor uniqueness or volume claim. Latest available Content Draft47896951755/job146902007027 skipped generation/lint/PR; Issue88 provider acceptance remains unverified. No provider rerun, secrets, outreach or customer-data changes. Exact-head CI/browser, screenshot review and same-SHA main smoke/Vercel/public checks gate release; final receipts belong in the PR. Full audit, historical exposure and task/conversion acceptance remain open.

## Organic asset measurement readiness: 11 December 2026

- [x] Implement bounded private organic evidence selection: reserve one of four GSC focused page-query/device slots for the returned tool/blog click leader, then fill from impression leaders without duplicates or extra API budget. Verify real encrypted collection/decryption after release; keep actual analytics private.
- [ ] Verify organic visitor -> completed task -> returning use -> paying customer through actual authorized private receipts and consent review. Source data-layer pushes and synthetic tests alone are not conversions. Existing GTM/GA4 account receipt/configuration access remains unavailable; do not add tracking/vendor/storage before reviewing that boundary.
- [ ] Validate repeat client-review/retesting demand from small SEO agencies and website teams before paid-feature or generator/page expansion. Retain existing Schema Toolkit market gates and the observation window for PR114; avoid metadata churn.
- [ ] Establish a private monthly income/cost/refund ledger, separating software subscriptions from implementation services. Reconcile with authorized financial receipts; no price/payment/auth/secret changes or public financial/customer records.
- [ ] Document deployment/rollback, backup/restore verification, support, dependencies, IP/account ownership and transfer requirements. Disclose unresolved security/provider/customer-data restrictions; do not assume accounts or contracts transfer automatically.

Owner direction: build a profitable, transferable micro-SaaS through useful organic acquisition. No paid traffic/ads, purchased links, artificial usage/reviews, doorway pages or mass content; no unsolicited outreach, marketplace listing or sale execution. Internal milestones are first ten paying customers with repeat use, first $500 monthly revenue with known profit, several months of retention/acquisition records and less than two hours of routine owner work weekly. These are targets, not forecasts or achieved results. Full audit remains open.

## Operational handover: 12 December 2026

- [x] Document a source-verified [release/recovery/support/dependency runbook](OPERATIONS-HANDOVER.md), including Next-mediated Critters use and code-rebuild versus database-backup limits.
- [ ] Privately verify backup inventory and obtain approval for an isolated restore drill; confirm actual recovery objectives, account/contract/IP ownership and transfer acceptance. Documentation alone does not close the earlier handover-verification item.

Fresh encrypted native GSC finalized Web 12 November-9 December versus 15 October-11 November was reviewed privately with click-leader query/device coverage. The cutoff predates PR114; preserve its observation window and market gates. No verified completion/returning/customer/revenue receipts or new demand evidence justifies another feature/page/title change. Current CI/uptime/Vercel are healthy; PR101/102 remain independent. Latest Content Draft48661158304/job149562125992 skipped generation/lint/PR; Issue88 remains unverified. Audit retains five moderate findings and no high/critical. No dependency, app/UI, tracking, auth/payment, secret, provider or customer-data change. Exact-head CI/browser and same-SHA production checks gate the documentation release.
