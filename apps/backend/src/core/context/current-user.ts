import { env } from "../config/env.js";

export type CurrentUserContext = {
  userId: string;
  email: string;
  fullName: string;
};

export function getCurrentUserContext(): CurrentUserContext {
  return {
    userId: env.DEFAULT_USER_ID,
    email: env.DEFAULT_USER_EMAIL,
    fullName: env.DEFAULT_USER_NAME
  };
}

export function getCurrentUserId(): string {
  return env.DEFAULT_USER_ID;
}
