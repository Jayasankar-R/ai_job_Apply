import { Router, type Router as ExpressRouter } from "express";
import { ApplicationsController } from "./controller.js";
import { ApplicationsRepository } from "./repository.js";
import { ApplicationsService } from "./service.js";

export const applicationsRouter: ExpressRouter = Router();

const applicationsRepository = new ApplicationsRepository();
const applicationsService = new ApplicationsService(applicationsRepository);
const applicationsController = new ApplicationsController(applicationsService);

applicationsRouter.get("/", applicationsController.listApplications);
applicationsRouter.post("/", applicationsController.createApplication);
applicationsRouter.patch("/:applicationId/status", applicationsController.updateApplicationStatus);
