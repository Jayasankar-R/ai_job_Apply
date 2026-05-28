import { Router, type Router as ExpressRouter } from "express";
import { ApplyController } from "./controller.js";
import { ApplyService } from "./service.js";
import { ApplyBatchController } from "./batch-controller.js";
import { ApplyBatchService } from "./batch-service.js";
import { JobsRepository } from "../jobs/repository.js";
import { ApplicationsRepository } from "../applications/repository.js";
import { ResumesRepository } from "../resumes/repository.js";
import { MatchScoringService } from "../match-scoring/service.js";
import { ApplyHistoryController } from "./history-controller.js";
import { ApplyBatchEnqueueController } from "./batch-enqueue-controller.js";

export const applyRouter: ExpressRouter = Router();

const applyService = new ApplyService();
const applyController = new ApplyController(applyService);

applyRouter.post("/manual-login", applyController.manualLogin);
applyRouter.post("/", applyController.apply);

const jobsRepository = new JobsRepository();
const applicationsRepository = new ApplicationsRepository();
const resumesRepository = new ResumesRepository();
const matchScoringService = new MatchScoringService();
const batchService = new ApplyBatchService(
  jobsRepository,
  applicationsRepository,
  resumesRepository,
  matchScoringService,
  applyService
);
const batchController = new ApplyBatchController(batchService);

applyRouter.post("/batch", batchController.run);
const batchEnqueueController = new ApplyBatchEnqueueController();
applyRouter.post("/batch/enqueue", batchEnqueueController.enqueue);

const historyController = new ApplyHistoryController();
applyRouter.get("/history", historyController.history);

