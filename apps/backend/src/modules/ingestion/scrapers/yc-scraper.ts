import { JobSource } from "@prisma/client";
import { env } from "../../../core/config/env.js";
import { JobScraper, ScrapedJob } from "../types.js";
import { safeScrapeWithPlaywright } from "../utils.js";

export class YCombinatorScraper implements JobScraper {
  readonly source = JobSource.Y_COMBINATOR;

  async scrape(): Promise<ScrapedJob[]> {
    const jobs = await safeScrapeWithPlaywright(env.YC_JOBS_URL, this.source, "Y Combinator");
    return jobs.map((job) => ({ ...job, sourceJobId: `yc:${job.sourceJobId}` })) as ScrapedJob[];
  }
}
