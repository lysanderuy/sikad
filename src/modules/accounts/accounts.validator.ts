import { z } from 'zod'

const field = z.string().trim().min(1).max(64)
export const loginSchema = z.object({
  email: z.email().max(254),
  password: z.string().min(10).max(128),
})
export const registrationSchema = loginSchema.extend({
  name: field,
  role: z.enum(['homeowner', 'driver']),
  vehicle: z.string().trim().max(12),
  block: z.string().trim().max(64),
  lot: z.string().trim().max(64),
  phase: z.string().trim().max(64),
})
export type LoginInput = z.infer<typeof loginSchema>
export type RegistrationInput = z.infer<typeof registrationSchema>
