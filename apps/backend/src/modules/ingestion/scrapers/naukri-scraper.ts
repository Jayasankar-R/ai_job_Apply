import { JobSource } from "@prisma/client";
import { env } from "../../../core/config/env.js";
import { JobScraper, ScrapedJob } from "../types.js";
import { safeScrapeWithPlaywright } from "../utils.js";

export class NaukriScraper implements JobScraper {
  readonly source = JobSource.NAUKRI;

  async scrape(): Promise<ScrapedJob[]> {
    if (!env.NAUKRI_JOBS_URL) return [];
    const jobs = await safeScrapeWithPlaywright(env.NAUKRI_JOBS_URL, this.source, "Naukri");
    return jobs.map((job) => ({
      ...job,
      sourceJobId: job.sourceJobId.startsWith("naukri:") ? job.sourceJobId : `naukri:${job.sourceJobId}`
    })) as ScrapedJob[];
  }
}
