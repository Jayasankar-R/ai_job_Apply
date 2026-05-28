import { Router, type Router as ExpressRouter } from "express";
import { AiController } from "./controller.js";
import { AiService } from "./service.js";

export const aiRouter: ExpressRouter = Router();

const aiService = new AiService();
const aiController = new AiController(aiService);

aiRouter.post("/match-score", aiController.scoreMatch);
aiRouter.post("/cover-letter", aiController.generateCoverLetter);
aiRouter.post("/recruiter-email", aiController.generateRecruiterEmail);
