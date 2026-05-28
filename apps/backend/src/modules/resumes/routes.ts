import { Router, type Router as ExpressRouter } from "express";
import multer from "multer";
import { ResumesController } from "./controller.js";
import { ResumesRepository } from "./repository.js";
import { ResumesService } from "./service.js";

export const resumesRouter: ExpressRouter = Router();

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 10 * 1024 * 1024
  }
});

const resumesRepository = new ResumesRepository();
const resumesService = new ResumesService(resumesRepository);
const resumesController = new ResumesController(resumesService);

resumesRouter.post("/parse", upload.single("file"), resumesController.parseResume);
