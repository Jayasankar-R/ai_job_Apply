import { JobSource } from "@prisma/client";

export type ScrapedJob = {
  sourceJobId: string;
  sourceUrl: string;
  title: string;
  company: string;
  location?: string;
  description: string;
  employmentType?: string;
  compensation?: string;
  requiredSkills?: string[];
  publishedAt?: Date;
};

export interface JobScraper {
  readonly source: JobSource;
  scrape(): Promise<ScrapedJob[]>;
}
