import { JobSource } from "@prisma/client";
import { AppError } from "../../core/errors/app-error.js";
import { logger } from "../../core/logger/logger.js";
import { JobsRepository } from "../jobs/repository.js";
import { GreenhouseScraper } from "./scrapers/greenhouse-scraper.js";
import { InstahyreScraper } from "./scrapers/instahyre-scraper.js";
import { LeverScraper } from "./scrapers/lever-scraper.js";
import { LinkedInScraper } from "./scrapers/linkedin-scraper.js";
import { NaukriScraper } from "./scrapers/naukri-scraper.js";
import { YCombinatorScraper } from "./scrapers/yc-scraper.js";
import { JobScraper } from "./types.js";

export class IngestionService {
  private readonly scrapers: Partial<Record<JobSource, JobScraper>>;

  constructor(private readonly jobsRepository: JobsRepository) {
    this.scrapers = {
      [JobSource.GREENHOUSE]: new GreenhouseScraper(),
      [JobSource.LEVER]: new LeverScraper(),
      [JobSource.LINKEDIN]: new LinkedInScraper(),
      [JobSource.NAUKRI]: new NaukriScraper(),
      [JobSource.INSTAHYRE]: new InstahyreScraper(),
      [JobSource.Y_COMBINATOR]: new YCombinatorScraper()
    };
  }

  getSyncSources(): JobSource[] {
    return [
      JobSource.GREENHOUSE,
      JobSource.LEVER,
      JobSource.LINKEDIN,
      JobSource.NAUKRI,
      JobSource.INSTAHYRE,
      JobSource.Y_COMBINATOR
    ];
  }

  async scrapeAndStore(source: JobSource) {
    const scraper = this.scrapers[source];
    if (!scraper || source === JobSource.MANUAL) {
      throw new AppError(`No scraper configured for source: ${source}`, 400, "SCRAPER_NOT_CONFIGURED");
    }

    const scrapedJobs = await scraper.scrape();
    let persisted = 0;

    for (const job of scrapedJobs) {
      await this.jobsRepository.create({
        source,
        sourceJobId: job.sourceJobId,
        sourceUrl: job.sourceUrl,
        title: job.title,
        company: job.company,
        location: job.location,
        description: job.description,
        employmentType: job.employmentType,
        compensation: job.compensation,
        requiredSkills: job.requiredSkills,
        publishedAt: job.publishedAt
      });
      persisted += 1;
    }

    logger.info({ source, fetched: scrapedJobs.length, persisted }, "Completed job source sync");
    return { source, fetched: scrapedJobs.length, persisted };
  }
}
