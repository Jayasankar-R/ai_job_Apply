import { Router, type Router as ExpressRouter } from "express";
import { IngestionController } from "./controller.js";

export const ingestionRouter: ExpressRouter = Router();

const ingestionController = new IngestionController();

ingestionRouter.post("/sync", ingestionController.triggerAll);
ingestionRouter.post("/sync/:source", ingestionController.triggerBySource);
ingestionRouter.get("/health", ingestionController.health);
