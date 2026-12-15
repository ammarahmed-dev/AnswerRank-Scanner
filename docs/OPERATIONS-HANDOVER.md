# Operations and handover runbook

Reviewed 12 December 2026. This is an operating procedure and evidence inventory for a future operator, not a declaration that the business is transfer-ready. Keep private account contacts, recovery codes, invoices, customer records and analytics in an owner-controlled private register. No account transfer, production rollback, database restore or secret change was performed for this review. See the [organic asset plan](ORGANIC-ASSET-PLAN.md) for customer and financial acceptance gates.

## Release and recovery

The code repository is `ammarahmed-dev/AnswerRank-Scanner`; protected `main` auto-deploys to the Vercel `answer-rank-scanner` project serving `https://www.aeocheck.co/`. Start with current main and read [CLAUDE.md](../CLAUDE.md) and [ROADMAP.md](ROADMAP.md). Inspect open PRs and fresh `claude/wip-*` claims before claiming work. A claim contained in main is released; an encrypted GSC request branch is a read request, not an implementation claim. Do not modify another agent's work or rewrite main.

For a routine low-risk release:

1. Create one focused branch and PR. Review the diff for secrets, private records, accidental generated files and unrelated changes. Auth, permissions, payment/pricing, customer-data handling, destructive database changes and architecture-critical changes need explicit owner approval.
2. Use the Node version in [CI](../.github/workflows/ci.yml), install the lockfile with `npm ci`, then run the commands below. Run these sequentially where generated Next types/build output share files. Do not replace failed checks with skips. App/UI changes also need relevant preview/browser cases and original desktop/mobile captures; synthetic fixtures must not contact paid providers or become business metrics.
3. Require green checks on the exact PR head before squash-merging to protected main. Vercel preview deployment is disabled for `claude/*` in [vercel.json](../vercel.json), so use a credential-free local production preview and the exact-head CI browser job. Never describe the PR branch as deployed to production.
4. Confirm the resulting main SHA's CI build/browser and public-smoke jobs, inspect their actual logs, and check GitHub's Vercel status for that same SHA. The read-only [public release gate](../scripts/verify-public-release.mjs) waits for Vercel success and checks public routes; it does not exercise signed-in or paid journeys. Independently check the routes listed below, expected content types and anonymous `/api/account` returning 401. Inspect any changed live content/canonical or client bundle as relevant.
5. Record PR/head/main SHA, checks, deployment URL, limitations and next measurement. Release only the claim branch to the shipped main SHA using an expected-head lease. Keep daily operation enabled while broader work remains unfinished.

```bash
npm ci
npx tsc --noEmit
npm run lint
node scripts/link-lint.mjs
node --test scripts/tests/check-public-docs-privacy.test.mjs scripts/tests/select-gsc-topic.test.mjs
node scripts/check-public-docs-privacy.mjs
npx vitest run --maxWorkers=2
npm run build
```

CI additionally runs `tests/browser/services.mjs` with installed Chromium. A local `npm start -- --port 3051` after build provides a credential-free HTTP preview. Stop only the server process you started. A build without Supabase public configuration verifies public rendering, not hosted login or private account behavior. Public release checks: `/`, `/pricing`, `/blog`, `/api/stats`, `/sample-report`, `/services/aeo-geo-implementation`, `/tools`, `/tools/schema-checker`, `/tools/faq-schema-validator` and `/llms.txt`. Expect JSON for stats, text for llms.txt and HTML otherwise. Discard response bodies for private/account or aggregate stats checks. Do not submit production scans, contact forms, emails or purchases just to prove public availability.

### Failed deployment or production incident

Stop risky follow-ups. Capture the failed SHA, non-sensitive error, last verified main/deployment and affected public routes. For a reversible code-only regression, prefer a focused revert PR through the same required checks. Confirm intervening releases and database compatibility before selecting a prior version. Never force-push main.

If urgent recovery requires Vercel Instant Rollback, an authorized operator must verify the eligible prior production deployment and current account permissions/plan in Vercel before acting. After rollback, verify the actual served deployment, public routes and cron state, then reconcile Git main with a reviewed fix/revert. A successful rollback is not assumed from the button click. Vercel documents that old build configuration/environment can be stale and cron definitions follow the selected deployment; rollback disables automatic production-domain assignment until an appropriate deployment is promoted to undo it. Check the actual state before resuming releases. No rollback drill or account eligibility was established here. This runbook authorizes no database restore or account/secret changes.

## Recoverable code is not a database backup

Today's clean dependency install, tests, fresh build and credential-free HTTP preview reproduce application code from its commit/lockfile. They do not restore hosted Auth, customer rows, storage objects, deployment settings or provider accounts. The [database installation recipe](../supabase/README.md), manifest and SQL tests reconstruct a synthetic empty/known-upgrade schema only. Never replay bootstrap or all historical migrations on an existing database.

Before claiming operational recovery readiness, the owner must privately record and verify:

| Item | Required evidence | Current boundary |
| --- | --- | --- |
| Supabase database | Project/plan, actual backup timestamps and retention, restore permissions, encrypted storage/custodian, agreed recovery point/time | No backup catalogue, retention or recovery objectives verified in this review |
| Storage and Auth/config | Inventory of actually used object storage, OAuth settings, redirects, custom roles and external dependencies | Database backup does not establish object/config recovery |
| Isolated restore drill | Explicit approval, isolated destination, protected backup access, no production endpoints or outbound jobs, schema/RLS/RPC and row/integrity checks, measured recovery time | Not performed; requires approval before handling customer data or incurring infrastructure cost |
| Code/deployment configuration | Recoverable commit/lockfile; private environment-name inventory and authorized vault access; build/domain/cron settings | Public build reproducible; production secret/config recreation unverified |
| Retention and cleanup | Owner-approved export/deletion/retention policy and controlled drill cleanup | Unresolved; do not delete production or backup data |

Supabase's backup documentation is plan-dependent; database backups exclude Storage API objects and do not preserve custom-role passwords. Confirm the actual project's coverage rather than assuming provider defaults. Do not export customer data to Git, public logs, plaintext Actions artifacts or this document. No new backup schedule, paid feature or production SQL is enabled here.

## Dependency and service inventory

Use `package-lock.json` and a fresh `npm audit --omit=dev` with each dependency review; a clean audit is not a security certification. Current review retains five moderate css-what findings and no high/critical. Do not apply npm's suggested Cheerio/Critters major downgrades blindly or force a cross-major selector override. Review compatible parent releases and actual parser/API behavior separately.

**Correction to the 10 December source-only inference:** Critters is a framework-mediated dependency. `next.config.ts` enables `experimental.optimizeCss`; installed Next's `dist/server/post-process.js` conditionally requires Critters. A bounded invocation of that actual Next function with the installed packages loaded Critters once when enabled, returned processed HTML, and left the disabled fixture unchanged without loading it. This verifies the available path, not that every App Router production response traverses it, exploit reachability or safety for arbitrary CSS. Lack of an application import is insufficient evidence to remove this package. App Cheerio selector arguments inspected previously were fixed/local constants; broader security review remains open.

| System | Repository evidence | Operator acceptance before handover |
| --- | --- | --- |
| Next/React, Cheerio, Critters | package manifest/lock, next.config.ts, build/tests | Compatible dependency remediation, licenses and framework-mediated uses reviewed |
| Vercel/DNS/domain | Main deployment status, vercel.json; cron routes for monitor/follow-up email | Owner/billing/registrar/DNS access, eligible rollback, domain renewal and cron settings privately verified |
| Supabase/Auth | lib/supabase-config.ts, lib/supabase-browser.ts, migrations/install recipe | Backup/restore, hosted permissions/redirects and customer-data transfer acceptance |
| Lemon Squeezy | Checkout/webhook routes | Account/contract transfer rules, private subscription/refund reconciliation and approved sandbox acceptance |
| Resend/cron | Email routes, cron definitions | Domain verification, delivery/support ownership, suppression and approved sink testing |
| Scan/content providers | lib/ai-provider.ts; Content Draft workflow | Budget/limits, account terms and live acceptance; Issue88 unresolved, a skipped generator does not verify Anthropic |
| Google Search Console | Existing readonly service account and encrypted collection workflow | Property access verified per fresh request; credential custody and future permissions reviewed privately |
| GTM/GA4 | Published GA destination; partial source event contract | Runtime consent/routing and authorized private receipts; no accepted task/returning-user/revenue reporting |

Environment names are documented in [the example](../.env.example); it is an inventory starting point, not proof production is complete. Do not print or copy environment values. Preserve the current provider budget and readonly GSC scope. For private evidence follow [PRIVATE-GSC-COLLECTION.md](PRIVATE-GSC-COLLECTION.md); connectivity discards metrics. Keep recipient private keys ephemeral and outside the repository.

## Support and ownership register

Use owner-approved support channels only; this document sends no outreach. For an inbound problem record the affected public route, time, non-sensitive error, release SHA and severity privately. Avoid report/share tokens, pasted JSON-LD, customer URLs, account identifiers or payment details in public issues. Separate a saved service enquiry from email delivery and a subscription payment. Escalate uncertain entitlement/payment/data loss to the owner without changing rights or promising refunds. Keep actual support/maintenance time for the private workload ledger; an aspirational workload target is not an SLA.

Before a sale or transfer, maintain a private register with system, current legal owner, billing owner, admin/recovery custodian, transfer conditions, required approvals and buyer acceptance receipt. Do not give a buyer personal account passwords. GitHub repository transfer, Vercel project transfer, domain/DNS transfer, database/data responsibility and payment/provider agreements require separate checks; none implies the others. GitHub notes that repository secrets/webhooks/deploy keys remain associated during transfer, so credential/access review and approved rotation must be explicitly planned.

No root LICENSE file was found in this review. That absence does not establish exclusive ownership or permission to redistribute all code, content, images, fonts or dependency assets. Record author/contributor assignments, dependency notices and asset provenance before claiming transferable IP. Account/legal/IP/financial validation remains unverified. No marketplace listing, valuation, sale execution or contract assurance is made.

## Next acceptance checks

- Confirm private backup inventory and an owner-approved isolated restore plan before any restore/export action.
- Obtain authorized analytics account receipts/configuration and review consent before adding tracking. Evaluate matching finalized nonbrand intent/device evidence for the shipped toolkit; do not count PRs as growth.
- Verify IP/account ownership, subscription versus service receipts, costs/refunds and actual owner time privately. Retain the existing market gates until distinct task and customer evidence justify expansion.
- Review compatible dependency parents; full security/provider/historical-exposure and hosted customer-data acceptance remain open.

Primary operator references, checked 12 December 2026: [Vercel Instant Rollback](https://vercel.com/docs/instant-rollback), [Vercel project transfer](https://vercel.com/docs/projects/transferring-projects), [Supabase backups](https://supabase.com/docs/guides/platform/backups), [GitHub repository transfer](https://docs.github.com/en/repositories/creating-and-managing-repositories/transferring-a-repository). Provider instructions describe capabilities; they do not verify this project's plan, ownership or recovery readiness.

## Subscription continuity

[Lemon Squeezy’s transition guide](https://docs.lemonsqueezy.com/migration) gives a March 31, 2027 processing cutoff, including renewals. Begin now and resolve eligibility before mid-January. The current [store portal](https://docs.lemonsqueezy.com/help/online-store/customer-portal) uses the checkout email. A merchant session can show different purchases from a buyer session.

1. Confirm legal entity, supported country, product eligibility, fees, tax responsibility, payout access and payment-method support with the owner. Evaluate Stripe Managed Payments first and an alternate merchant of record if unavailable. Keep implementation invoices separate. Do not assume a dashboard redirect proves eligibility.
2. In isolation map checkout variants, ownership, one-time rights, recurring terms, discounts and renewal dates. Test signed events, replay, out-of-order delivery, failed payment and recovery, cancellation through paid term, expiry, refunds and portal access with fixtures. Check app access after each event. Never use a live buyer for testing.
3. Require explicit owner approval before provider onboarding, credentials, checkout changes, customer communications, exports or migration. The [subscription migration process](https://docs.lemonsqueezy.com/migration) starts a 14-day notice and opt-out period when a Managed Payments batch is started. No manual duplicate subscriptions. Keep original billing and management for unmoved accounts.
4. Reconcile the private mapping report against each system before retiring old handlers. Check exactly one billing source, correct next charge, currency and interval, unchanged access, and portal routing per provider. On discrepancy freeze further batches, retain both event histories and escalate before retrying. A code rollback cannot undo a provider transfer.
5. At renewal verify a paid invoice, date advancement, webhook receipt and continuing entitlement separately. Escalate missing evidence, duplicate charges or mismatches privately. Track actual repeat use only with verified consent and receipt paths. Deduct fees, refunds, hosting and support before reporting profit.
