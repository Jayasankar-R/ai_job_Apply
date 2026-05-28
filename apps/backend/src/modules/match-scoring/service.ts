import { AppError } from "../../core/errors/app-error.js";

export type MatchScoringInput = {
  resumeText: string;
  resumeSkills: string[];
  jobTitle: string;
  company: string;
  jobDescription: string;
  requiredSkills?: string[];
};

export type MatchScoringResult = {
  matchScore: number; // 0..100
  missingSkills: string[];
  strengths: string[];
  summary: string;
};

function normalizeSkill(s: string): string {
  return s.trim().toLowerCase();
}

function uniqueLower(values: string[]): string[] {
  return [...new Set(values.map(normalizeSkill).filter(Boolean))];
}

export class MatchScoringService {
  /**
   * Lightweight local scoring (no LLM dependency).
   * Uses overlap between (requiredSkills + extracted keywords) and resume skills/text.
   */
  scoreLocal(input: MatchScoringInput): MatchScoringResult {
    if (!input.resumeText?.trim()) {
      throw new AppError("Missing resume text", 400, "MISSING_RESUME_TEXT");
    }

    const resumeTextLower = input.resumeText.toLowerCase();
    const resumeSkills = uniqueLower(input.resumeSkills ?? []);

    const required = uniqueLower(input.requiredSkills ?? []);
    const requiredPresent = required.filter(
      (sk) => resumeSkills.includes(sk) || resumeTextLower.includes(sk)
    );
    const missingSkills = required.filter((sk) => !requiredPresent.includes(sk));

    // If required skills missing, still allow a partial score based on general keyword overlap.
    const baseFromRequired =
      required.length === 0 ? 55 : Math.round((requiredPresent.length / required.length) * 70);

    // Bonus from title/company keywords appearing in resume text (very small).
    const titleTokens = uniqueLower(
      input.jobTitle.split(/[^a-zA-Z0-9+.#]+/g).filter((t) => t.length >= 3)
    );
    const titleHits = titleTokens.filter((t) => resumeTextLower.includes(t)).length;
    const bonus = Math.min(15, titleHits * 3);

    const matchScore = Math.max(0, Math.min(100, baseFromRequired + bonus));

    const strengths = requiredPresent.slice(0, 8).map((s) => s);
    const summary =
      required.length === 0
        ? `Scored using resume signals (no explicit requiredSkills).`
        : `Matched ${requiredPresent.length}/${required.length} required skills.`;

    return { matchScore, missingSkills, strengths, summary };
  }
}

