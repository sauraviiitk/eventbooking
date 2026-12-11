import { z } from 'zod';

export const roleSchema = z.enum(['USER', 'ADMIN']);
export type RoleDto = z.infer<typeof roleSchema>;

export const registerRequestSchema = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters').max(80),
  email: z.string().trim().email('Enter a valid email address').max(254),
  // bcrypt only uses the first 72 bytes, so longer passwords are rejected rather than truncated.
  password: z
    .string()
    .min(8, 'Password must be at least 8 characters')
    .max(72, 'Password must be at most 72 characters')
    .regex(/[A-Za-z]/, 'Password must contain a letter')
    .regex(/\d/, 'Password must contain a digit'),
});
export type RegisterRequest = z.infer<typeof registerRequestSchema>;

export const loginRequestSchema = z.object({
  email: z.string().trim().min(1, 'Email is required'),
  password: z.string().min(1, 'Password is required'),
});
export type LoginRequest = z.infer<typeof loginRequestSchema>;

export interface UserDto {
  id: string;
  name: string;
  email: string;
  role: RoleDto;
}

export interface AuthResponse {
  user: UserDto;
  token: string;
}
