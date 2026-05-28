import type { Request, Response } from "express";
import { getCurrentUserId } from "../../core/context/current-user.js";
import type { UsersService } from "./service.js";

export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  me = async (_req: Request, res: Response) => {
    const userId = getCurrentUserId();
    const user = await this.usersService.getMe(userId);
    res.status(200).json({ data: user });
  };
}

