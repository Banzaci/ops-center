import { z } from 'zod';
// TODO ASK Vad står dto för?
// Validate credentials without modifying the submitted password.
export const loginSchema = z.strictObject({
  email: z.string()
    .trim()
    .toLowerCase()
    .max(254)
    .pipe(z.email()),

  password: z.string().min(1).max(128),
});

export type LoginDto = z.infer<typeof loginSchema>;