const SKILL_KEYWORDS = [
  "javascript",
  "typescript",
  "python",
  "java",
  "golang",
  "react",
  "next.js",
  "node.js",
  "express",
  "postgresql",
  "mysql",
  "mongodb",
  "redis",
  "docker",
  "kubernetes",
  "aws",
  "gcp",
  "azure",
  "graphql",
  "rest",
  "prisma",
  "playwright",
  "tailwind",
  "git"
];

export type ParsedResume = {
  skills: string[];
  technologies: string[];
  experience: string[];
  education: string[];
};

function normalizeLines(rawText: string): string[] {
  return rawText
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);
}

function extractSection(lines: string[], sectionHeaders: RegExp[]): string[] {
  const headerIndex = lines.findIndex((line) => sectionHeaders.some((header) => header.test(line)));
  if (headerIndex === -1) return [];

  const stopIndex = lines.findIndex((line, idx) => {
    if (idx <= headerIndex) return false;
    return /^(summary|projects|certifications|awards|skills|experience|education|work history)$/i.test(
      line
    );
  });

  const end = stopIndex === -1 ? lines.length : stopIndex;
  return lines.slice(headerIndex + 1, end).filter((line) => line.length > 1);
}

function unique(values: string[]): string[] {
  return [...new Set(values.map((v) => v.trim()).filter(Boolean))];
}

export function parseResumeText(rawText: string): ParsedResume {
  const lines = normalizeLines(rawText);
  const lower = rawText.toLowerCase();

  const detectedSkills = SKILL_KEYWORDS.filter((skill) => lower.includes(skill)).map((skill) =>
    skill
      .split(" ")
      .map((x) => x.charAt(0).toUpperCase() + x.slice(1))
      .join(" ")
  );

  const skillsSection = extractSection(lines, [/^skills?$/i, /^technical skills?$/i]);
  const technologiesSection = extractSection(lines, [/^technologies$/i, /^tech stack$/i]);
  const experienceSection = extractSection(lines, [
    /^experience$/i,
    /^work experience$/i,
    /^professional experience$/i,
    /^employment history$/i
  ]);
  const educationSection = extractSection(lines, [/^education$/i, /^academic background$/i]);

  const splitItems = (items: string[]) =>
    items
      .flatMap((item) => item.split(/[|,•]/g))
      .map((item) => item.trim())
      .filter(Boolean);

  return {
    skills: unique([...detectedSkills, ...splitItems(skillsSection)]),
    technologies: unique(splitItems(technologiesSection)),
    experience: unique(experienceSection),
    education: unique(educationSection)
  };
}
