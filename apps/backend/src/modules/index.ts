import { Router, type Router as ExpressRouter } from "express";
import { aiRouter } from "./ai/routes.js";
import { applicationsRouter } from "./applications/routes.js";
import { coverLettersRouter } from "./cover-letters/routes.js";
import { ingestionRouter } from "./ingestion/routes.js";
import { jobsRouter } from "./jobs/routes.js";
import { recruiterMessagesRouter } from "./recruiter-messages/routes.js";
import { resumesRouter } from "./resumes/routes.js";
import { recruiterDiscoveryRouter } from "./recruiter-discovery/routes.js";
import { usersRouter } from "./users/routes.js";
import { applyRouter } from "./apply/routes.js";

export const apiRouter: ExpressRouter = Router();

apiRouter.use("/jobs", jobsRouter);
apiRouter.use("/resumes", resumesRouter);
apiRouter.use("/ai", aiRouter);
apiRouter.use("/applications", applicationsRouter);
apiRouter.use("/cover-letters", coverLettersRouter);
apiRouter.use("/recruiter-messages", recruiterMessagesRouter);
apiRouter.use("/ingestion", ingestionRouter);
apiRouter.use("/recruiter-discovery", recruiterDiscoveryRouter);
apiRouter.use("/users", usersRouter);
apiRouter.use("/apply", applyRouter);
