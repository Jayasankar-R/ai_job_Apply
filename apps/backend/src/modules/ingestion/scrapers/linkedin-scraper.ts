import { JobSource } from "@prisma/client";
import { env } from "../../../core/config/env.js";
import { JobScraper, ScrapedJob } from "../types.js";
import { safeScrapeWithPlaywright } from "../utils.js";

export class LinkedInScraper implements JobScraper {
  readonly source = JobSource.LINKEDIN;

  async scrape(): Promise<ScrapedJob[]> {
    if (!env.LINKEDIN_JOBS_URL) return [];
    const jobs = await safeScrapeWithPlaywright(env.LINKEDIN_JOBS_URL, this.source, "LinkedIn");
    return jobs.map((job) => ({
      ...job,
      sourceJobId: job.sourceJobId.startsWith("linkedin:") ? job.sourceJobId : `linkedin:${job.sourceJobId}`
    })) as ScrapedJob[];
  }
}
