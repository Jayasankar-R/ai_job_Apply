import { JobSource } from "@prisma/client";
import { env } from "../../../core/config/env.js";
import { JobScraper, ScrapedJob } from "../types.js";
import { parseCsv, withRetry } from "../utils.js";

export class LeverScraper implements JobScraper {
  readonly source = JobSource.LEVER;

  async scrape(): Promise<ScrapedJob[]> {
    const companies = parseCsv(env.LEVER_COMPANIES);
    const jobs: ScrapedJob[] = [];

    for (const company of companies) {
      const companyJobs = await withRetry(async () => {
        const response = await fetch(`https://api.lever.co/v0/postings/${encodeURIComponent(company)}?mode=json`);
        if (!response.ok) {
          throw new Error(`Lever API failed for ${company}: ${response.status}`);
        }

        const json = (await response.json()) as Array<{
          id: string;
          text: string;
          hostedUrl: string;
          categories?: { location?: string; commitment?: string };
          descriptionPlain?: string;
          createdAt?: number;
        }>;

        return json.map((job) => ({
          sourceJobId: job.id,
          sourceUrl: job.hostedUrl,
          title: job.text,
          company,
          location: job.categories?.location,
          employmentType: job.categories?.commitment,
          description: job.descriptionPlain ?? "",
          publishedAt: job.createdAt ? new Date(job.createdAt) : undefined
        }));
      }, this.source);

      jobs.push(...companyJobs);
    }

    return jobs;
  }
}
