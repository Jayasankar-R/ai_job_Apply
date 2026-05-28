import { Router, type Router as ExpressRouter } from "express";
import { RecruiterMessagesRepository } from "./repository.js";
import { RecruiterMessagesService } from "./service.js";
import { RecruiterMessagesController } from "./controller.js";

export const recruiterMessagesRouter: ExpressRouter = Router();

const repository = new RecruiterMessagesRepository();
const service = new RecruiterMessagesService(repository);
const controller = new RecruiterMessagesController(service);

recruiterMessagesRouter.get("/gmail/auth-url", controller.getAuthUrl);
recruiterMessagesRouter.get("/gmail/callback", controller.handleCallback);
recruiterMessagesRouter.get("/gmail/status", controller.getStatus);
recruiterMessagesRouter.post("/gmail/disconnect", controller.disconnect);
recruiterMessagesRouter.post("/send-outreach", controller.enqueueOutreach);
recruiterMessagesRouter.get("/", controller.listMessages);
