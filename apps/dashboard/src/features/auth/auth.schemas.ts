import { z } from "zod";

export const registerSchema = z.strictObject({
  email: z.string().trim().toLowerCase().max(254).pipe(
    z.email(),
  ),
  password: z.string().min(process.env.NODE_ENV === 'development' ? 1 : 15).max(128),
});

export const loginSchema = z.strictObject({
  email: z.string().trim().toLowerCase().max(254).pipe(
    z.email(),
  ),
  password: z.string().min(1).max(128),
});

export const currentUserSchema = z.object({
  id: z.uuid(),
  role: z.enum(["ADMIN", "OWNER", "WORKER"]),
});