import { Router, type Router as ExpressRouter } from "express";
import { JobsController } from "./controller.js";
import { JobsRepository } from "./repository.js";
import { JobsService } from "./service.js";

export const jobsRouter: ExpressRouter = Router();

const jobsRepository = new JobsRepository();
const jobsService = new JobsService(jobsRepository);
const jobsController = new JobsController(jobsService);

jobsRouter.get("/", jobsController.listJobs);
jobsRouter.post("/", jobsController.createJob);
