import { Router, type Router as ExpressRouter } from "express";
import { UsersController } from "./controller.js";
import { UsersRepository } from "./repository.js";
import { UsersService } from "./service.js";

export const usersRouter: ExpressRouter = Router();

const usersRepository = new UsersRepository();
const usersService = new UsersService(usersRepository);
const usersController = new UsersController(usersService);

usersRouter.get("/me", usersController.me);

