import { Router, type Router as ExpressRouter } from "express";
import { RecruiterDiscoveryRepository } from "./repository.js";
import { RecruiterDiscoveryService } from "./service.js";
import { RecruiterDiscoveryController } from "./controller.js";

export const recruiterDiscoveryRouter: ExpressRouter = Router();

const repository = new RecruiterDiscoveryRepository();
const service = new RecruiterDiscoveryService(repository);
const controller = new RecruiterDiscoveryController(service);

recruiterDiscoveryRouter.post("/discover", controller.discoverRecruiters);
recruiterDiscoveryRouter.get("/", controller.listRecruiters);
recruiterDiscoveryRouter.post("/validate", controller.validateEmail);
recruiterDiscoveryRouter.post("/fallback", controller.generateFallback);
