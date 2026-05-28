import { AppError } from "../../core/errors/app-error.js";
import { env } from "../../core/config/env.js";
import {
  buildCoverLetterPrompt,
  buildMatchScorePrompt,
  buildRecruiterEmailPrompt
} from "./prompts.js";

type OpenRouterMessage = {
  role: "system" | "user" | "assistant";
  content: string;
};

type MatchScoreInput = {
  resumeText: string;
  jobTitle: string;
  company: string;
  jobDescription: string;
  requiredSkills?: string[];
};

type CoverLetterInput = {
  fullName: string;
  email?: string;
  jobTitle: string;
  company: string;
  jobDescription: string;
  resumeText: string;
  tone?: "professional" | "friendly" | "confident";
};

type RecruiterEmailInput = {
  fullName: string;
  email?: string;
  jobTitle: string;
  company: string;
  recruiterName?: string;
  resumeHighlights: string[];
  tone?: "professional" | "friendly" | "concise";
};

export class AiService {
  async scoreResumeMatch(input: MatchScoreInput) {
    const content = await this.callOpenRouter([
      {
        role: "system",
        content: "You evaluate resume-job fit and return valid JSON when requested."
      },
      { role: "user", content: buildMatchScorePrompt(input) }
    ]);

    return this.parseJsonResponse<{
      matchScore: number;
      missingSkills: string[];
      strengths: string[];
      summary: string;
    }>(content, "MATCH_SCORE_PARSE_ERROR");
  }

  async generateCoverLetter(input: CoverLetterInput) {
    const content = await this.callOpenRouter([
      {
        role: "system",
        content: "You are an expert cover letter writer. Return plain text unless asked otherwise."
      },
      { role: "user", content: buildCoverLetterPrompt(input) }
    ]);

    return { content };
  }

  async generateRecruiterEmail(input: RecruiterEmailInput) {
    const content = await this.callOpenRouter([
      {
        role: "system",
        content: "You generate concise recruiter outreach emails and follow format instructions."
      },
      { role: "user", content: buildRecruiterEmailPrompt(input) }
    ]);

    return this.parseJsonResponse<{ subject: string; body: string }>(
      content,
      "RECRUITER_EMAIL_PARSE_ERROR"
    );
  }

  private async callOpenRouter(messages: OpenRouterMessage[]): Promise<string> {
    const response = await fetch("https://openrouter.ai/api/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${env.OPENROUTER_API_KEY}`
      },
      body: JSON.stringify({
        model: env.OPENROUTER_MODEL,
        messages
      })
    });

    if (!response.ok) {
      const errorBody = await response.text();
      throw new AppError(`OpenRouter request failed: ${errorBody}`, 502, "OPENROUTER_REQUEST_FAILED");
    }

    const json = (await response.json()) as {
      choices?: Array<{ message?: { content?: string } }>;
    };

    const content = json.choices?.[0]?.message?.content;
    if (!content) {
      throw new AppError("OpenRouter returned an empty response", 502, "OPENROUTER_EMPTY_RESPONSE");
    }

    return content.trim();
  }

  private parseJsonResponse<T>(raw: string, errorCode: string): T {
    try {
      return JSON.parse(raw) as T;
    } catch {
      throw new AppError("Model response was not valid JSON", 502, errorCode);
    }
  }
}
