import { z } from 'zod';
import { userRolesList } from '../../../../core/constants/role';

// Register schema
export const registerSchema = z.object({
  username: z.string()
    .min(3, 'Username must be at least 3 characters')
    .max(30, 'Username must be at most 30 characters')
    .regex(/^[a-zA-Z0-9_]+$/, 'Username can only contain letters, numbers, and underscores'),
  email: z.string()
    .email('Please provide a valid email address'),
  password: z.string()
    .min(6, 'Password must be at least 6 characters')
    .regex(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/, 'Password must contain at least one lowercase letter, one uppercase letter, and one number'),
  role: z.enum(userRolesList),
  name: z.string().min(1, "Name is required")
});

export type RegisterInput = z.infer<typeof registerSchema>;

// Login schema
export const loginSchema = z.object({
  email: z.string()
    .email('Please provide a valid email address'),
  password: z.string()
    .min(1, 'Password is required')
});

export type LoginInput = z.infer<typeof loginSchema>;

const MAX_UPLOAD_SIZE = 2.5 * 1024 * 1024; // 2.5MB

// Profile Update schema
export const profileUpdateSchema = z.object({
  username: z.string()
    .min(3, 'Username must be at least 3 characters')
    .max(30, 'Username must be at most 30 characters')
    .regex(/^[a-zA-Z0-9_]+$/, 'Username can only contain letters, numbers, and underscores')
    .transform(v => v === "" ? undefined : v)
    .optional(),
  email: z.string()
    .email('Please provide a valid email address')
    .transform(v => v === "" ? undefined : v)
    .optional(),
  name: z.string()
    .transform(v => v === "" ? undefined : v)
    .optional(),
  image: z.instanceof(File).refine(
            (file) => file.size <= MAX_UPLOAD_SIZE,
            `File size must be less than ${MAX_UPLOAD_SIZE / (1024 * 1024)}MB.`)
    .nullable()
    .optional() 
});
