import raw from "@/data/ai-readiness-study.json";

export type StudySite = {
  domain: string;
  category: string;
  robotsReachable: boolean;
  blocked: string[];
  blocksSearchCrawler: boolean;
  blocksGptbot: boolean;
  blocksAnyAi: boolean;
  llmsTxt: boolean;
  homeReachable: boolean;
  jsonLd: boolean;
  organizationSchema: boolean;
  faqSchema: boolean;
};

export type StudyStats = {
  total: number;
  robotsChecked: number;
  homepagesChecked: number;
  blocksSearchCrawler: number;
  blocksGptbot: number;
  blocksAnyAi: number;
  llmsTxt: number;
  jsonLd: number;
  organizationSchema: number;
  faqSchema: number;
};

export const STUDY_DATE: string = raw.collectedAt;
export const STUDY_SITES = raw.results as StudySite[];

const count = (sites: StudySite[], pick: (s: StudySite) => boolean) => sites.filter(pick).length;

/** Robots-based numbers use only sites whose robots.txt we could read; schema numbers only sites whose homepage loaded. */
export function computeStats(sites: StudySite[]): StudyStats {
  const robots = sites.filter((s) => s.robotsReachable);
  const homes = sites.filter((s) => s.homeReachable);
  return {
    total: sites.length,
    robotsChecked: robots.length,
    homepagesChecked: homes.length,
    blocksSearchCrawler: count(robots, (s) => s.blocksSearchCrawler),
    blocksGptbot: count(robots, (s) => s.blocksGptbot),
    blocksAnyAi: count(robots, (s) => s.blocksAnyAi),
    llmsTxt: count(sites, (s) => s.llmsTxt),
    jsonLd: count(homes, (s) => s.jsonLd),
    organizationSchema: count(homes, (s) => s.organizationSchema),
    faqSchema: count(homes, (s) => s.faqSchema),
  };
}

export const pct = (part: number, whole: number) => (whole ? Math.round((part / whole) * 100) : 0);

/** Compare only the two named agents at the root path. Missing files are not allows. */
export function compareOpenAiRules(sites: StudySite[]) {
  const counts = { trainingOnly: 0, searchOnly: 0, both: 0, neither: 0, unreadable: 0 };
  for (const site of sites) {
    if (!site.robotsReachable) {
      counts.unreadable++;
      continue;
    }
    const training = site.blocked.includes("gptbot");
    const search = site.blocked.includes("oai-searchbot");
    if (training && search) counts.both++;
    else if (training) counts.trainingOnly++;
    else if (search) counts.searchOnly++;
    else counts.neither++;
  }
  return counts;
}
