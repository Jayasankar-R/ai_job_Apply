import { JobSource } from "@prisma/client";
import { env } from "../../../core/config/env.js";
import { JobScraper, ScrapedJob } from "../types.js";
import { parseCsv, withRetry } from "../utils.js";

export class GreenhouseScraper implements JobScraper {
  readonly source = JobSource.GREENHOUSE;

  async scrape(): Promise<ScrapedJob[]> {
    const boardTokens = parseCsv(env.GREENHOUSE_BOARD_TOKENS);
    const jobs: ScrapedJob[] = [];

    for (const token of boardTokens) {
      const boardJobs = await withRetry(async () => {
        const response = await fetch(
          `https://boards-api.greenhouse.io/v1/boards/${encodeURIComponent(token)}/jobs`
        );
        if (!response.ok) {
          throw new Error(`Greenhouse API failed for ${token}: ${response.status}`);
        }
        const json = (await response.json()) as {
          jobs: Array<{
            id: number;
            absolute_url: string;
            title: string;
            location?: { name?: string };
            content?: string;
            updated_at?: string;
          }>;
        };

        return json.jobs.map((job) => ({
          sourceJobId: String(job.id),
          sourceUrl: job.absolute_url,
          title: job.title,
          company: token,
          location: job.location?.name,
          description: job.content ?? "",
          publishedAt: job.updated_at ? new Date(job.updated_at) : undefined
        }));
      }, this.source);

      jobs.push(...boardJobs);
    }

    return jobs;
  }
}
