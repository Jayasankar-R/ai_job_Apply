import { PDFParse } from "pdf-parse";
import path from "path";
import { promises as fs } from "fs";
import { AppError } from "../../core/errors/app-error.js";
import { ResumesRepository } from "./repository.js";
import { parseResumeText } from "./parser.js";

type ParseAndStoreInput = {
  userId: string;
  fileName: string;
  fileBuffer: Buffer;
  fileUrl?: string;
};

export class ResumesService {
  constructor(private readonly resumesRepository: ResumesRepository) {}

  async parseAndStore(input: ParseAndStoreInput) {
    if (!input.fileName.toLowerCase().endsWith(".pdf")) {
      throw new AppError("Only PDF files are supported", 400, "UNSUPPORTED_FILE_TYPE");
    }

    const parser = new PDFParse({ data: input.fileBuffer });
    const parsedPdf = await parser.getText().finally(async () => {
      await parser.destroy();
    });
    const extractedText = parsedPdf.text.trim();

    if (!extractedText) {
      throw new AppError("Could not extract text from the PDF", 400, "PDF_TEXT_EXTRACTION_FAILED");
    }

    const parsed = parseResumeText(extractedText);

    // Persist the PDF to disk so browser automation can upload it later.
    // Stored within backend workspace storage/ to avoid external paths.
    const uploadsDir = path.resolve("storage", "uploads");
    await fs.mkdir(uploadsDir, { recursive: true });
    const safeName = input.fileName.replace(/[^\w.\-() ]+/g, "_");
    const diskFileName = `${Date.now()}-${safeName}`;
    const diskPath = path.join(uploadsDir, diskFileName);
    await fs.writeFile(diskPath, input.fileBuffer);

    const resume = await this.resumesRepository.create({
      userId: input.userId,
      fileName: input.fileName,
      fileUrl: input.fileUrl ?? `file://${diskPath}`,
      extractedText,
      parsed
    });

    return {
      ...resume,
      structuredData: {
        skills: parsed.skills,
        experience: parsed.experience,
        education: parsed.education,
        technologies: parsed.technologies
      }
    };
  }
}
