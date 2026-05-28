type MatchScorePromptInput = {
  resumeText: string;
  jobTitle: string;
  company: string;
  jobDescription: string;
  requiredSkills?: string[];
};

type CoverLetterPromptInput = {
  fullName: string;
  email?: string;
  jobTitle: string;
  company: string;
  jobDescription: string;
  resumeText: string;
  tone?: "professional" | "friendly" | "confident";
};

type RecruiterEmailPromptInput = {
  fullName: string;
  email?: string;
  jobTitle: string;
  company: string;
  recruiterName?: string;
  resumeHighlights: string[];
  tone?: "professional" | "friendly" | "concise";
};

export function buildMatchScorePrompt(input: MatchScorePromptInput): string {
  return `You are an expert technical recruiter.
Evaluate the candidate resume against the job description.

Return STRICT JSON with this shape:
{
  "matchScore": number, // 0-100
  "missingSkills": string[],
  "strengths": string[],
  "summary": string
}

Job Title: ${input.jobTitle}
Company: ${input.company}
Required Skills: ${(input.requiredSkills ?? []).join(", ")}
Job Description:
${input.jobDescription}

Resume:
${input.resumeText}`;
}

export function buildCoverLetterPrompt(input: CoverLetterPromptInput): string {
  return `You are a senior career assistant.
Generate a tailored, high-quality cover letter based on the provided job and resume.

Requirements:
- Tone: ${input.tone ?? "professional"}
- Keep it concise (250-400 words)
- Mention role and company clearly
- Use specific resume strengths aligned to job needs
- Do not invent facts
- Return plain text only

Candidate Name: ${input.fullName}
Candidate Email: ${input.email ?? "N/A"}
Job Title: ${input.jobTitle}
Company: ${input.company}
Job Description:
${input.jobDescription}

Resume:
${input.resumeText}`;
}

export function buildRecruiterEmailPrompt(input: RecruiterEmailPromptInput): string {
  return `You are a senior recruiter outreach specialist.
Generate a short outreach email to a recruiter for a job opportunity.

Requirements:
- Tone: ${input.tone ?? "concise"}
- 120-180 words
- Personalized opening
- Clear value proposition
- Strong but polite CTA
- Return STRICT JSON with:
{
  "subject": string,
  "body": string
}

Candidate Name: ${input.fullName}
Candidate Email: ${input.email ?? "N/A"}
Recruiter Name: ${input.recruiterName ?? "Hiring Team"}
Job Title: ${input.jobTitle}
Company: ${input.company}
Resume Highlights:
${input.resumeHighlights.map((x) => `- ${x}`).join("\n")}`;
}
