import type { Metadata } from "next";
import Link from "next/link";
import SiteFooter from "@/app/components/SiteFooter";
import SiteHeader from "@/app/components/SiteHeader";
import { buildPageMetadata, SITE_URL } from "@/lib/seo";
import { STUDY_DATE, STUDY_SITES, computeStats, compareOpenAiRules, pct } from "@/lib/ai-readiness-study";

export const metadata: Metadata = buildPageMetadata({
  title: "AI Readiness Study: How 85 Major Sites Treat AI Crawlers | AEOCheck",
  description:
    "We checked robots.txt, llms.txt and structured data on 85 well-known SaaS, media, ecommerce and AI sites. Compare GPTBot and OAI-SearchBot rules at the root path.",
  path: "/research/ai-readiness-study",
});

const CATEGORIES = ["SaaS", "Media", "Ecommerce", "AI companies"];

export default function AiReadinessStudyPage() {
  const all = computeStats(STUDY_SITES);
  const included = computeStats(STUDY_SITES.filter(s => s.homeReachable));
  const excluded = computeStats(STUDY_SITES.filter(s => !s.homeReachable));
  const neither = excluded.total - excluded.robotsChecked;
  const pair = compareOpenAiRules(STUDY_SITES);
  const rows = CATEGORIES.map((category) => {
    const sites = STUDY_SITES.filter((s) => s.category === category);
    return { category, ...computeStats(sites) };
  });
  const searchBlockers = STUDY_SITES.filter((s) => s.blocksSearchCrawler).map((s) => s.domain);

  const findings = [
    `${all.llmsTxt} of ${all.total} sites (${pct(all.llmsTxt, all.total)}%) met our llms.txt detection rule. We counted ${rows[0].llmsTxt} of ${rows[0].total} SaaS sites and ${rows[1].llmsTxt} of ${rows[1].total} media sites.`,
    `${all.blocksGptbot} of ${all.robotsChecked} readable robots.txt files (${pct(all.blocksGptbot, all.robotsChecked)}%) block GPTBot, OpenAI's training crawler. Media sites account for most of them (${rows[1].blocksGptbot} of ${rows[1].robotsChecked}).`,
    `${all.blocksSearchCrawler} of ${all.robotsChecked} (${pct(all.blocksSearchCrawler, all.robotsChecked)}%) block at least one AI search crawler (OAI-SearchBot, PerplexityBot or Claude-SearchBot). This measures rules at the root path only.`,
    `${all.organizationSchema} of ${all.homepagesChecked} homepages (${pct(all.organizationSchema, all.homepagesChecked)}%) declare Organization-type JSON-LD, and only ${all.faqSchema} (${pct(all.faqSchema, all.homepagesChecked)}%) have FAQPage markup on the homepage.`,
  ];

  const faqs = [
    {
      q: "How was the data collected?",
      a: `On ${STUDY_DATE} we fetched each site's /robots.txt, /llms.txt and homepage over plain HTTPS from one server, and inspected up to 600,000 characters per response. A readable robots file required a successful response, a content type without HTML and a user-agent match. A homepage counted on HTTP success alone. We looked for types in parseable JSON-LD scripts without running page JavaScript.`,
    },
    {
      q: "Is this a representative sample?",
      a: "No. The list is 85 well-known sites we picked by hand across four categories. It shows how prominent sites behave, not the whole web. We counted crawler rules among readable robots files and markup among successfully fetched homepages. The llms.txt figure counts positive detections across all attempted sites.",
    },
    {
      q: "Does blocking an AI crawler mean a site is not cited?",
      a: "Not necessarily. Robots.txt is one signal. Some systems also use licensed data or other crawlers, and robots.txt is advisory. A root-path rule alone cannot establish what happened on a particular article or in a particular answer.",
    },
    {
      q: "Does having llms.txt improve AI visibility?",
      a: "We make no such claim. The collector counted successful non-HTML responses starting with a # after any whitespace. A negative flag can mean a failed request or a format mismatch. This check cannot establish file quality, use or visibility.",
    },
  ];

  const schema = [
    {
      "@context": "https://schema.org",
      "@type": "Dataset",
      name: "AI readiness signals on 85 well-known websites",
      description: "robots.txt AI crawler rules, llms.txt detection and homepage structured data for 85 hand-picked sites.",
      url: `${SITE_URL}/research/ai-readiness-study`,
      dateModified: STUDY_DATE,
      creator: { "@type": "Organization", name: "AEOCheck", url: SITE_URL },
    },
    {
      "@context": "https://schema.org",
      "@type": "FAQPage",
      mainEntity: faqs.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
    },
  ];

  return (
    <main className="min-h-screen">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(schema) }} />
      <SiteHeader />
      <section className="launch-section llms-tool-section">
        <div className="launch-container">
          <div className="section-intro llms-tool-intro">
            <p className="launch-eyebrow">Data collected · {STUDY_DATE}</p>
            <h1>How {all.total} Major Sites Treat AI Crawlers</h1>
            <p>
              We checked robots.txt, llms.txt and homepage structured data on {all.total} well-known SaaS, media,
              ecommerce and AI sites. Here is what stood out.
            </p>
          </div>

          <div className="llms-tool-faq">
            <h2>Key findings</h2>
            <ul>
              {findings.map((f) => (
                <li key={f}><p>{f}</p></li>
              ))}
            </ul>
          </div>

          <section className="llms-tool-faq" style={{ display: "grid", gap: "1rem", gridTemplateColumns: "minmax(0, 1fr)" }} aria-labelledby="search-vs-training">
            <h2 id="search-vs-training" style={{ scrollMarginTop: "7rem" }}>Did sites block training and search together?</h2>
            <p>
              In the {STUDY_DATE} sample, <strong>{pair.trainingOnly} of {all.robotsChecked} readable robots.txt files</strong> blocked
              GPTBot at the root path without blocking OAI-SearchBot there. Another {pair.both} blocked both.
              Using a GPTBot block as a proxy for a ChatGPT search block would misclassify the first group.
            </p>
            <p>
              <a href="https://developers.openai.com/api/docs/bots">OpenAI documents separate controls</a> for
              GPTBot (training) and OAI-SearchBot (search). We compared each site’s recorded block list for
              these two names only, including rules inherited from wildcard groups. We excluded {pair.unreadable} sites
              without a readable file. “Neither” means we detected no block for either agent at <code>/</code>.
            </p>
            <table className="study-table" style={{ tableLayout: "fixed" }}>
              <caption>Root rules in readable files</caption>
              <thead>
                <tr><th scope="col" style={{ width: "70%" }}>Blocked agent</th><th scope="col">Files</th></tr>
              </thead>
              <tbody>
                <tr><td>GPTBot only</td><td>{pair.trainingOnly}</td></tr>
                <tr><td>OAI-SearchBot only</td><td>{pair.searchOnly}</td></tr>
                <tr><td>Both</td><td>{pair.both}</td></tr>
                <tr><td>Neither</td><td>{pair.neither}</td></tr>
              </tbody>
            </table>
            <p>
              <a href="/research/openai-root-rules-2026-10-04.csv" download>Download the category counts (CSV)</a>.
              Sum the four outcome columns across categories to reproduce the table. Compare each category with
              its readable count, especially for media sites where {rows[1].total - rows[1].robotsChecked} of {rows[1].total} files were unreadable.
            </p>
            <p>
              <a href="#search-vs-training">Link to this comparison</a>. Cite AEOCheck, AI Readiness Study,
              data collected {STUDY_DATE}, comparison published 2026-12-17. This historical sample measures
              declared rules. It cannot establish actual fetches, model training, rankings or citations.
            </p>
          </section>

          <section className="llms-tool-faq" style={{ display: "grid", gap: "1rem", gridTemplateColumns: "minmax(0, 1fr)" }} aria-labelledby="homepage-coverage">
            <h2 id="homepage-coverage" style={{ scrollMarginTop: "7rem" }}>What would a homepage-only audit miss?</h2>
            <p>
              <strong>Filtering out failed homepage requests would hide {excluded.blocksSearchCrawler} of {all.blocksSearchCrawler} recorded search-crawler blocks.</strong>{" "}
              We reanalyzed the {STUDY_DATE} records on 2026-12-22 without fetching the sites again.
              An audit that kept only sites with both responses would report {pct(included.blocksSearchCrawler, included.robotsChecked)}% instead of {pct(all.blocksSearchCrawler, all.robotsChecked)}% of readable robots files.
            </p>
            <table className="study-table" style={{ tableLayout: "fixed" }}>
              <caption>Sites blocking at least one search agent at /</caption>
              <thead><tr><th scope="col" style={{ width: "63%" }}>Robots file read</th><th scope="col">Blocks</th></tr></thead>
              <tbody>
                {([["Home loaded", included], ["Home failed", excluded], ["Total", all]] as const).map(([label, stats]) => (
                  <tr key={label}><th scope="row">{label}</th><td>{stats.blocksSearchCrawler} of {stats.robotsChecked}</td></tr>
                ))}
              </tbody>
            </table>
            <p>
              Count a site once if its recorded block list includes{" "}
              <a href="https://developers.openai.com/api/docs/bots">OAI-SearchBot</a>,{" "}
              <a href="https://docs.perplexity.ai/docs/resources/perplexity-crawlers">PerplexityBot</a> or{" "}
              <a href="https://support.claude.com/en/articles/8896518-does-anthropic-crawl-data-from-the-web-and-how-can-site-owners-block-the-crawler">Claude-SearchBot</a>.
              Split readable files by homepage fetch success. Add the two rows to recover the full count.
              Three of the four omitted blocks came from media sites and one from ecommerce.
            </p>
            <p>
              Another {all.total - all.robotsChecked} sites lacked a usable robots file. Of these, {neither} failed both checks and one returned a homepage.
              The snapshot stores flags without response bodies or failure reasons. We cannot tell why a fetch failed,
              whether a bot visited, or whether an answer cited a page. The result depends on this hand-picked sample.
            </p>
            <p>
              In a client audit, keep separate columns for page fetch, robots retrieval and the rule for each requested path.
              If a Webflow CMS article returns an error, retain the robots observation and mark the article’s schema as unknown.
              After publishing a repair, retest the exact article URL. A rule at the root cannot settle access to that article.
            </p>
            <p>
              <a href="/research/search-rule-coverage-2026-10-04.csv" download>Download coverage by category (CSV)</a>{" · "}
              <a href="#homepage-coverage">Link to this finding</a>
            </p>
            <p style={{ overflowWrap: "anywhere" }}>
              To reproduce the counts offline, use the{" "}
              <a href="https://github.com/ammarahmed-dev/AnswerRank-Scanner/blob/c5305a9ba3afb7d0d250ddbbaec8a26a4c70b996/data/ai-readiness-study.json">October data</a>{" "}
              and run <a href="https://github.com/ammarahmed-dev/AnswerRank-Scanner/blob/main/scripts/study-coverage.mjs"><code>node scripts/study-coverage.mjs</code></a>{" "}
              from the repository root with Node 22 or later. Compare its output with the CSV. The{" "}
              <a href="https://github.com/ammarahmed-dev/AnswerRank-Scanner/blob/c5305a9ba3afb7d0d250ddbbaec8a26a4c70b996/scripts/ai-readiness-study.mjs">original collector</a>{" "}
              makes live requests and replaces the snapshot. You do not need to run it.
            </p>
          </section>

          <div className="surface report-card" style={{ overflowX: "auto" }}>
            <h2 className="section-heading">By category</h2>
            <table className="study-table">
              <thead>
                <tr>
                  <th>Category</th>
                  <th>Sites</th>
                  <th>llms.txt detected</th>
                  <th>Block GPTBot</th>
                  <th>Block an AI search crawler</th>
                  <th>Organization schema</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.category}>
                    <td>{r.category}</td>
                    <td>{r.total}</td>
                    <td>{r.llmsTxt} ({pct(r.llmsTxt, r.total)}%)</td>
                    <td>{r.blocksGptbot} of {r.robotsChecked}</td>
                    <td>{r.blocksSearchCrawler} of {r.robotsChecked}</td>
                    <td>{r.organizationSchema} of {r.homepagesChecked}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="llms-tool-faq">
            <h2>Sites with a recorded AI search crawler block at the root</h2>
            <p>{searchBlockers.join(", ")}.</p>
            <p>
              A rule for the homepage can differ from one for an article. Use the{" "}
              <Link href="/tools/ai-crawler-checker">AI crawler checker</Link> to check a public page.
            </p>
            <h2>What to take from this</h2>
            <p>
              Decide separately which crawlers may access each section. For example, if a public guide should
              be available to search while training is restricted, check both agents against the guide’s exact
              path in the <Link href="/tools/robots-txt-tester">robots.txt tester</Link>. Retest after publishing
              any approved change. A crawler can still encounter a sign-in screen or a firewall.
            </p>
          </div>
          <p style={{ textAlign: "center" }}>
            <Link href="/#scanner" className="btn btn-primary">Scan your site free</Link>
          </p>

          <div className="llms-tool-faq">
            <h2>Method and limits</h2>
            {faqs.map((f) => (
              <div key={f.q} className="llms-tool-faq-item">
                <h3>{f.q}</h3>
                <p>{f.a}</p>
              </div>
            ))}
            <p>Want to cite this? Link to this page and name AEOCheck and the date above.</p>
          </div>
        </div>
      </section>
      <SiteFooter />
    </main>
  );
}
