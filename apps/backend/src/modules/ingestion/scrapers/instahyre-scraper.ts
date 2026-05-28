import { JobSource } from "@prisma/client";
import { env } from "../../../core/config/env.js";
import { JobScraper, ScrapedJob } from "../types.js";
import { safeScrapeWithPlaywright } from "../utils.js";

export class InstahyreScraper implements JobScraper {
  readonly source = JobSource.INSTAHYRE;

  async scrape(): Promise<ScrapedJob[]> {
    if (!env.INSTAHYRE_JOBS_URL) return [];
    const jobs = await safeScrapeWithPlaywright(env.INSTAHYRE_JOBS_URL, this.source, "Instahyre");
    return jobs.map((job) => ({
      ...job,
      sourceJobId: job.sourceJobId.startsWith("instahyre:") ? job.sourceJobId : `instahyre:${job.sourceJobId}`
    })) as ScrapedJob[];
  }
}
