# Schema Toolkit opportunity assessment

Reviewed 5 December 2026. Decision: preserve the shipped checker/create/review/repair workflow and hold new generator pages until a distinct task and demand case can be demonstrated. This is a research decision, not a product release, market-size estimate or claim that competition makes a market unattractive.

## Evidence and limits

- Fresh HYPD init/list returns connected sites with none selected. No property identity was reused. Local read-only GSC credentials are absent. Intended finalized Web 5 November-2 December versus 8 October-4 November totals, query/page comparisons, segments and trends were not retrieved. The public connectivity workflow deliberately discards analytics.
- No connected keyword-volume database was found. Volume, difficulty, geographic demand and traffic potential are unknown. English web searches on 5 December for local-business generators, software-application generators and product-price validation discover current task competitors; they are not a reproducible Google ranking report or a country/device-specific market census.
- Competitor observations below concern published pages and descriptions. No third-party form was submitted, paid API used, account created, privacy audit performed or competitor correctness benchmark run. No vendor's traffic, conversion, ranking or privacy claims are adopted as verified facts.
- Historical first-party schema/FAQ impressions support existing-product fit only. They do not measure worldwide demand or the effect of the 1-4 December releases. Keep raw private analytics outside this repository.

## Canonical task map and collision check

Source inspection: `app/tools`, `next.config.ts`, current tool links and blog references. The actual index is `/tools`; no generic `/tools/schema-generator` route or redirect was found. Do not describe an unbuilt hub as live.

| Intent group | Current canonical home | Completed task today | Expansion decision |
| --- | --- | --- | --- |
| Schema checker, JSON-LD checker/validator, structured-data inspection | `/tools/schema-checker` | URL inspection or local raw-JSON check/edit/retest/export, with explicit selected-field coverage and repair examples | Improve this canonical job when evidence warrants; no duplicate validator/checker synonym page |
| FAQ schema validation | `/tools/faq-schema-validator` | FAQ question/answer field inspection and local code checks | Distinct FAQ focus is already live; do not add another FAQ checker slug |
| FAQ JSON-LD generation | `/tools/faq-schema-generator` | Build questions/answers, export HTML, review an editable local JSON snapshot | Existing generator; preserve separation from validation intent |
| Article JSON-LD generation | `/tools/article-schema-generator` | Build article facts, export and review locally | Existing generator; no date/title churn or generic competing article page |
| Organization/WebSite generation | `/tools/organization-schema-generator` | Describe publisher/site identity, export and review locally | Existing identity task; it does not generate a full local-business address/hours model |
| Broad schema markup generator / JSON-LD generator | `/tools` links actual type tools | Select a real tool | Hold a new generic hub. A synonym page without additional task value is insufficient |
| Product / Offer generator | No dedicated generator route | Existing checker can inspect selected Product fields; product recommendations guide is informational | Hold a new page pending a differentiated task; do not repurpose the editorial guide into a competing generator landing page |
| LocalBusiness / local business schema generator | No dedicated generator route | Existing checker has a selected-field LocalBusiness checklist | Distinct address/hours generation could merit a tool, but not yet justified by demand evidence |
| SoftwareApplication / app / SaaS schema generator | No dedicated generator route | Existing checker recognizes the type; internal software pricing markup is not a generator for visitors | Distinct fact-generation task is possible; hold until demand and functional scope are verified |

A future type-specific generator must finish its own job before it earns a route. Route names in a proposal are not pages that can be linked from public content. Keep tool intent separate from the existing implementation-services enquiry page.

## Current published alternatives

| Candidate | Primary competitor page inspected | Published task shape | Implication, not a superiority claim |
| --- | --- | --- | --- |
| LocalBusiness | [Huu Tran generator](https://schema.huutran.dev/) | Business/address/hours fields, subtype selection, code output and external validation path | A basic name/address form is not demonstrated differentiation |
| SoftwareApplication | [CiteScore generator](https://citescore.vercel.app/software-application-schema-generator) | App/category/system/price fields, optional on-page rating and script output | Basic app JSON-LD generation already exists; never invent ratings to satisfy a search-feature checklist |
| Product / Offer | [Pointerflow generator](https://pointerflow.com/tools/product-schema-generator/) | Describes reading existing declarations, metadata and visible-page candidates, with uncertain inferred facts labelled | Even visible-fact prefill is not established as unique; it needs actual comparative task testing before an AEOCheck claim |
| Broad generator | [Agent1K schema generator](https://schema-generator.startwith1k.com/) | Multiple page types, HTML prefill control, code output and a readiness-check link | A generator-to-checker journey is already offered elsewhere; AEOCheck's shipped journey is useful functionality, not proof of uniqueness |

Do not copy these tools' examples or wording. Their published capabilities are research leads, not verified implementation or traffic evidence.

Native platform workflows also matter. [Shopify's structured_data filter](https://shopify.dev/docs/api/liquid/filters/structured_data) builds Product/ProductGroup and Article output from platform objects. [Webflow](https://help.webflow.com/hc/en-us/articles/45766917223955-Add-schema-markup-in-Webflow-to-improve-SEO-and-AEO) supports manual/AI page and Collection schema workflows with role and paid-plan conditions. A platform guide would need tested template/CMS troubleshooting and a real repair, beyond instructions to paste generic code. No platform guide is published by this assessment.

## Accuracy constraints that change the scope

- [Google's Product introduction](https://developers.google.com/search/docs/appearance/structured-data/product) separates product snippets and merchant listings and documents variant support. A future offer comparison must identify the intended item, variant, currency and offer before treating a difference as an error.
- [Google's LocalBusiness guide](https://developers.google.com/search/docs/appearance/structured-data/local-business) identifies name/address and location/subtype considerations. A future generator must handle real locations and hours explicitly; a populated object alone is not an address-quality assessment.
- [Google's SoftwareApplication guide](https://developers.google.com/search/docs/appearance/structured-data/software-app) includes name, price and rating/review requirements for that search feature. General Schema.org vocabulary, this tool's field checklist and Google's feature requirements are different layers. Missing genuine ratings must not trigger fabricated reviews.
- [Google's general guidelines](https://developers.google.com/search/docs/appearance/structured-data/sd-policies) allow multiple related items and require representative visible content. Multiple blocks alone do not establish a conflict. Neither syntactic validity nor a selected-field pass guarantees a search feature or actual AI citation.

### Local feasibility probe

The unchanged real `checkJsonLdBlocks` implementation was executed with these original fictional inputs. No network or production tool submission was involved.

| Input | Actual current result | Meaning for a future feature |
| --- | --- | --- |
| Product with `name` and an Offer whose `price` is `not-a-price` and currency is `???` | No missing checked fields; optional image/description/rating suggestions | Existing field-presence logic does not validate nested Offer values |
| LocalBusiness with `name` and `address: {}` | No missing checked fields; optional telephone/hours/URL suggestions | Existing object presence does not establish address completeness |
| SoftwareApplication with `name` and an Offer whose price is `not-a-price` | No missing checked fields; optional category/system suggestions | Existing checklist is not Google's software search-feature test |

These results match the checker’s disclosed limits; they are not a new bug report or a reason to silently widen its verdict. No parser/scoring/UI changes or new regression tests are shipped for this probe.

Reproduce using the existing TypeScript transpiler and `lib/schema-check-core.ts`, then call `checkJsonLdBlocks([JSON.stringify(input)])`. The three minimal input objects are:

```json
[
  {"@type":"Product","name":"Fictional notebook","offers":{"@type":"Offer","price":"not-a-price","priceCurrency":"???"}},
  {"@type":"LocalBusiness","name":"Fictional workshop","address":{}},
  {"@type":"SoftwareApplication","name":"Fictional planner","offers":{"@type":"Offer","price":"not-a-price"}}
]
```

## Priority and entry conditions

1. Restore private measurement access and assess the shipped cluster. Use finalized paired 28-day property totals and filtered nonbrand query/page comparisons with intent/device mix; seven-day movement is an alert only. Use actual completed-task/enquiry receipts when available, not PR counts. No fresh-data conclusion can be substituted while access is blocked.
2. Research a narrow Product/Offer or platform repair task on the existing checker before a new generator. Potential product value is finding a concrete implementation mismatch; demand is unknown and item/variant matching introduces material accuracy risk. Entry requires an observed task case plus demand evidence. Start with bounded local processing where practical, explicit unknown/conflicting states, exact source pointers and a reviewable repair/retest path. It must not change live merchant prices, fetch new paid services, guess ratings or call itself a full validator.
3. Hold LocalBusiness and SoftwareApplication generators as distinct candidates. Effort is moderate, but testing location/hours or price/review semantics is more than adding form fields. Neither outranks the existing cluster without verified demand and task completion value. Do not assign numeric opportunity scores without underlying data.
4. Hold the generic generator hub and cloned type-by-platform pages. Build only after real inventory and distinct tested platform instructions justify them.

Before selecting implementation, record: evidence source/date/geography (if provided), intended user/output, current canonical destination, alternatives, concrete functional gap, estimated effort/risk, test fixtures and success measure. Keyword-database volume/difficulty, if later available, must name provider, geography and retrieval date and remain separate from GSC impressions. Do not buy/install a provider or run paid APIs without authorization.

A go decision needs both demand evidence and a scoped useful task; a no-go is allowed when either is missing. This gate does not promise rankings, a traffic deadline or a market-volume threshold. The owner's first 1,000 monthly nonbrand organic clicks remains an aspirational milestone.

## Current operating blockers

HYPD selection: https://app.hypd.ai/sources?select=search-console&utm_source=mcp&utm_content=none_selected . Latest Content Draft 47283259390 / job 144873716413 succeeded by skipping generation, link lint and PR creation. Issue #88 remains open; successful provider generation is unverified. No paid rerun, key change or outreach. Existing main CI/Vercel are healthy and production dependency audit is clear; full audit, historical analytics exposure cleanup and actual provider/conversion acceptance remain open.
