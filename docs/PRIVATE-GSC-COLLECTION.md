# Private Search Console evidence through GitHub Actions

The existing service account reads Search Console through GitHub Actions. HYPD is not required. `GSC Connectivity` proves authorized API access but intentionally discards its response; the Content Draft selector uses bounded evidence internally and publishes only a selected public topic. Neither delivers private analytics to the daily engineer.

`GSC Private Report (encrypted)` closes that delivery gap without changing Google credentials/scopes, repository permissions, application routes or provider budgets. It uses the existing service account with `webmasters.readonly`, discovers and verifies the exact requested domain identity using Google Sites.list before analytics queries, and makes no Search Console writes. It does not repair the separate content-generation provider acceptance issue.

## Trust and publication boundary

- Only a repository writer's explicit push to `claude/gsc-private-<requestId>` changing `.github/gsc-private-request.json` triggers collection. No schedule, main push, PR/fork trigger or `pull_request_target` flow.
- The workflow checks out collector code from protected `main`. The triggering branch supplies only a sparse-checked-out public recipient request; no code from that checkout executes with Google credentials.
- The request binds a random identifier, branch and fresh timestamp to an RSA public key. Requests expire after twelve hours. This is an ephemeral data-encryption recipient, not a Google authentication credential or a new stored repository secret.
- Results stay in runner memory until sealed using a fresh AES-256-GCM key and nonce. RSA-OAEP with SHA-256 wraps that key. A version/request identifier is authenticated as associated data. Only ciphertext is written/uploaded; logs have fixed non-echoing success/failure messages.
- The artifact contains only the encrypted envelope and expires after one day. Artifact size/timing, the public recipient key and request metadata remain visible. This is not metadata hiding, a cryptographic audit or cleanup of earlier Git/log/artifact copies.
- A temporary private key and decrypted report remain outside this repository with restrictive filesystem modes. Losing the temporary key makes that artifact unreadable; create a new request instead of copying credentials into the workspace or Git.
- Verify GitHub run/job provenance and artifact SHA256 before decryption. Encryption alone does not authenticate the GitHub producer: anyone knowing a public key can encrypt to it. Decryption also checks expected request and trusted-collector commits.

## One collection

1. Start from current main; inspect CI, active work and the existing GSC connection. Never dispatch the retired feedback publisher or restore public metrics logging.
2. Run `node scripts/gsc-private-local.mjs prepare`. It creates a restricted temporary directory outside this project and returns its path, random request identifier and request branch name. The directory contains a public `request.json` and a separate `recipient-private.pem`. Never print, publish or upload the private file.
3. Using the GitHub connector, create the returned `claude/gsc-private-...` branch from verified main. Commit **only** the public `request.json` contents at `.github/gsc-private-request.json` on that branch. Do not put this file on main, open a content PR for it, or publish any analytics. The request branch is a read request, not an agent work claim; do not move it back to main, because deleting its request would retrigger a missing-request run. No production deploy is enabled for `claude/*`.
4. Wait for the exact request commit's `GSC Private Report (encrypted)` run to succeed. Check that the collector checkout used the expected protected-main commit and the sparse request checkout used the expected request commit. Public logs should contain no analytics/provider bodies/tokens. A generic failure does not imply an empty report or zero traffic.
5. Download that run's `gsc-private-<runId>-<attempt>` artifact through the connector. Verify its run/head identity and declared SHA256, then extract only `gsc-private-report.json` into the same private temporary directory. Do not extract arbitrary archive paths over repository files.
6. Run `node scripts/gsc-private-local.mjs decrypt <temporary-directory> <envelope-file> <expected-request-commit> <expected-collector-commit>`. It writes `private-report.json` beside the temporary key without printing its data. A mismatched key, request, commit, tag or ciphertext fails without a plaintext output.
7. Analyze privately. Keep raw rows/keys out of public repo files, PRs, issues, logs and plaintext artifacts. Save owner-facing reports only in an authorized private destination. The public decision log can record dates, methodology, limitations and engineering outcomes without private numeric performance prose.
8. Create a new temporary key/request for each future collection. No Google or browser login is needed. Do not treat a previous connectivity check, old snapshot or successful encryption-only synthetic test as a fresh API-data receipt.

## Evidence and limits

The report requests Web/final data for two consecutive 28-day windows ending three Pacific-calendar days before collection. This is a conservative cutoff, not Google's guarantee that every requested day is finalized or present. Property totals come from an ungrouped property-aggregated call and are not sums of anonymized query rows. Both periods include query, page, device and country/device tables; the daily series covers their combined range. Up to four observed tool/blog pages receive filtered query and query/device breakdowns. One slot reserves the positive click leader across both returned periods; remaining slots use combined impressions without duplicates. If no positive clicks are returned, all slots use impressions. Click ties use impressions then URL; this is selection among returned rows, not proof of the global click leader or a conversion ranking. The encrypted report records its selection method and chosen click leader.

Global grouped tables allow bounded pagination; focused breakdowns have a single bounded page. Full bounded pages are conservatively marked capped. Even uncapped results are not an exhaustive export: anonymization, internal API top-row limits and omitted dates remain. Empty tables are preserved as empty, not invented zero metrics. Average positions mix query/device/country composition; seven-day movement is an alert rather than a success metric. Budget is bounded by an analytics-request ceiling (plus authentication and one site-discovery read), per-request response/timeout limits, payload size and job timeout. No contexts, external content providers or paid APIs are fetched.

Measurement delivery is one scoped engineering item. Review the shipped acquisition cluster with matching finalized nonbrand intent/device evidence and verified task/enquiry receipts before selecting a new generator or page. A period comparison alone does not attribute causality to a release, and merged PRs are not growth.

## Primary references

- [Google Sites.list](https://developers.google.com/webmaster-tools/v1/sites/list): verify the exact requested property through the existing readonly scope.
- [Google Search Analytics query](https://developers.google.com/webmaster-tools/v1/searchanalytics/query): readonly scope, Pacific dates, ungrouped totals, dimensions/filtering, limits and aggregation.
- [GitHub workflow triggers](https://docs.github.com/en/actions/reference/workflows-and-actions/events-that-trigger-workflows#push): explicit push events and fork/PR boundaries. Connector writes must be user/app-authorized writes; workflow-generated default-token events can be suppressed by GitHub.
- [Node 22 crypto](https://nodejs.org/docs/latest-v22.x/api/crypto.html): standard authenticated-encryption and RSA-OAEP primitives, rather than a new cipher or dependency.

The existing Google service-account authentication helper and credentials are unchanged. Full security/provider/conversion acceptance and historical exposure cleanup remain separate.
