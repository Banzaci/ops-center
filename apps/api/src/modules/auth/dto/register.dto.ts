import { z } from 'zod';

// Accept only valid account registration credentials.
export const registerSchema = z.strictObject({
  email: z.string()
    .trim()
    .toLowerCase()
    .max(254)
    .pipe(z.email()),

  password: z.string().min(process.env.NODE_ENV === 'development' ? 1 : 15).max(128),
});

export type RegisterDto = z.infer<typeof registerSchema>;