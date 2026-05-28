import { Prisma } from "@prisma/client";
import { prisma } from "../../core/db/prisma.js";

const userSelect = {
  id: true,
  email: true,
  fullName: true,
  createdAt: true,
  updatedAt: true
} satisfies Prisma.UserSelect;

export type UserDTO = Prisma.UserGetPayload<{ select: typeof userSelect }>;

export class UsersRepository {
  async findById(userId: string): Promise<UserDTO | null> {
    return prisma.user.findUnique({
      where: { id: userId },
      select: userSelect
    });
  }
}

