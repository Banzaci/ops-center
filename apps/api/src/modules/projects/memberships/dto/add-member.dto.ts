import { z } from 'zod';

export const addMemberSchema = z.strictObject({
  userId: z.uuid(),
});

export type AddMemberDto = z.infer<typeof addMemberSchema>;