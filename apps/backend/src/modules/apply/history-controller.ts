import type { Request, Response } from "express";
import { z } from "zod";
import { getCurrentUserId } from "../../core/context/current-user.js";
import { prisma } from "../../core/db/prisma.js";

const querySchema = z.object({
  limit: z.coerce.number().int().positive().max(500).optional()
});

type ApplyHistoryItem = {
  jobId?: string;
  jobUrl?: string;
  platform?: string;
  status: "submitted" | "not_submitted" | "failed";
  error?: string;
  createdAt: string;
};

export class ApplyHistoryController {
  history = async (req: Request, res: Response) => {
    const query = querySchema.parse(req.query);
    const userId = getCurrentUserId();

    const rows = await prisma.auditLog.findMany({
      where: {
        userId,
        action: { in: ["AUTO_APPLY_ATTEMPT", "AUTO_APPLY_FAILED"] }
      },
      orderBy: { createdAt: "desc" },
      take: query.limit ?? 200,
      select: {
        action: true,
        metadata: true,
        createdAt: true,
        details: true
      }
    });

    const byJobId: Record<string, ApplyHistoryItem> = {};
    const byJobUrl: Record<string, ApplyHistoryItem> = {};

    for (const row of rows) {
      const md = (row.metadata ?? {}) as any;
      const jobId = typeof md.jobId === "string" ? md.jobId : undefined;
      const jobUrl = typeof md.jobUrl === "string" ? md.jobUrl : undefined;

      const item: ApplyHistoryItem = {
        jobId,
        jobUrl,
        platform: typeof md.platform === "string" ? md.platform : undefined,
        status:
          row.action === "AUTO_APPLY_FAILED"
            ? "failed"
            : md.submitted
              ? "submitted"
              : "not_submitted",
        error: typeof md.error === "string" ? md.error : row.action === "AUTO_APPLY_FAILED" ? row.details : undefined,
        createdAt: row.createdAt.toISOString()
      };

      if (jobId && !byJobId[jobId]) byJobId[jobId] = item;
      if (jobUrl && !byJobUrl[jobUrl]) byJobUrl[jobUrl] = item;
    }

    res.status(200).json({ data: { byJobId, byJobUrl } });
  };
}

