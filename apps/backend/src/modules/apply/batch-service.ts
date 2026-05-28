import { ApplicationStatus, JobSource } from "@prisma/client";
import { AppError } from "../../core/errors/app-error.js";
import { getCurrentUserId } from "../../core/context/current-user.js";
import { JobsRepository } from "../jobs/repository.js";
import { ApplicationsRepository } from "../applications/repository.js";
import { ResumesRepository } from "../resumes/repository.js";
import { MatchScoringService } from "../match-scoring/service.js";
import { ApplyService, type ApplyPlatform } from "./service.js";

export type BatchRunInput = {
  sources: Array<"NAUKRI" | "LINKEDIN">;
  limit: number;
  minScoreToApply: number;
  maxApplies: number;
  dryRun?: boolean;
};

export class ApplyBatchService {
  constructor(
    private readonly jobsRepository: JobsRepository,
    private readonly applicationsRepository: ApplicationsRepository,
    private readonly resumesRepository: ResumesRepository,
    private readonly scoringService: MatchScoringService,
    private readonly applyService: ApplyService
  ) {}

  async run(input: BatchRunInput) {
    const userId = getCurrentUserId();
    const latestResume = await this.resumesRepository.findLatestByUser(userId);

    if (!latestResume) {
      throw new AppError("No resume found. Upload a resume first.", 400, "RESUME_NOT_FOUND");
    }

    // Convert sources
    const prismaSources: JobSource[] = input.sources.map((s) =>
      s === "NAUKRI" ? JobSource.NAUKRI : JobSource.LINKEDIN
    );

    const jobs = await this.jobsRepository.listForSources({
      sources: prismaSources,
      limit: input.limit
    });

    const scored = [];
    for (const job of jobs) {
      const score = this.scoringService.scoreLocal({
        resumeText: latestResume.extractedText,
        resumeSkills: latestResume.parsedSkills ?? [],
        jobTitle: job.title,
        company: job.company,
        jobDescription: job.description,
        requiredSkills: job.requiredSkills ?? []
      });

      const app = await this.applicationsRepository.upsertMatch({
        userId,
        jobId: job.id,
        matchScore: score.matchScore,
        missingSkills: score.missingSkills
      });

      scored.push({ job, score, application: app });
    }

    scored.sort((a, b) => (b.score.matchScore ?? 0) - (a.score.matchScore ?? 0));

    const toApply = scored
      .filter((x) => x.score.matchScore >= input.minScoreToApply)
      .slice(0, input.maxApplies);

    const applyResults: any[] = [];
    if (!input.dryRun) {
      for (const item of toApply) {
        const platform: ApplyPlatform =
          item.job.source === JobSource.NAUKRI ? "NAUKRI" : "LINKEDIN";
        try {
          const result = await this.applyService.apply({
            platform,
            jobUrl: item.job.sourceUrl
          });

          // Persist "applied" if we believe submission happened.
          // Note: For Naukri/LinkedIn this is still best-effort (OTP/CAPTCHA may block).
          if (result.submitted) {
            await this.applicationsRepository.upsertMatch({
              userId,
              jobId: item.job.id,
              matchScore: item.score.matchScore,
              missingSkills: item.score.missingSkills,
              status: ApplicationStatus.APPLIED,
              notes: `Auto-apply submitted via ${platform} at ${new Date().toISOString()}`
            });
          }

          applyResults.push({ jobId: item.job.id, platform, ok: true, result });
        } catch (error) {
          applyResults.push({
            jobId: item.job.id,
            platform,
            ok: false,
            error: (error as Error)?.message ?? String(error)
          });
        }
      }
    }

    return {
      resumeId: latestResume.id,
      scoredCount: scored.length,
      appliedCount: applyResults.length,
      top: scored.slice(0, 25).map((x) => ({
        jobId: x.job.id,
        source: x.job.source,
        title: x.job.title,
        company: x.job.company,
        url: x.job.sourceUrl,
        matchScore: x.score.matchScore,
        missingSkills: x.score.missingSkills
      })),
      applyResults
    };
  }
}

