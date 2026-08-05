import { z } from "zod"
import { ROLES } from "../constants/roles.js"

const addressSchema = z.object({
  fullName: z
    .string()
    .trim()
    .min(2, "Full name must be at least 2 characters")
    .max(50),

  phone: z
    .string()
    .regex(/^[6-9]\d{9}$/, "Invalid Indian phone number"),

  street: z
    .string()
    .trim()
    .min(3, "Street is required"),

  city: z
    .string()
    .trim()
    .min(2, "City is required"),

  state: z
    .string()
    .trim()
    .min(2, "State is required"),

  country: z
    .string()
    .default("India"),

  pincode: z
    .string()
    .regex(/^\d{6}$/, "Invalid pincode"),

  isDefault: z
    .boolean()
    .optional()
    .default(false),
});

export const registerSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Name must be at least 2 characters")
    .max(50),

  email: z
    .string()
    .trim()
    .email("Invalid email address")
    .toLowerCase(),

  password: z
    .string()
    .min(8, "Password must be at least 8 characters")
    .max(30)
    .regex(/[A-Z]/, "Must contain one uppercase letter")
    .regex(/[a-z]/, "Must contain one lowercase letter")
    .regex(/[0-9]/, "Must contain one number")
    .regex(/[!@#$%^&*]/, "Must contain one special character"),

  role: z
    .enum(Object.values(ROLES))
    .optional(),

  addresses: z
    .array(addressSchema)
    .optional(),
});

export const loginSchema = z.object({
    email: z
        .string()
        .trim()
        .email(),

    password: z
        .string()
        .min(8,"Password is required")
})

export const updateProfileSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2)
    .max(50)
    .optional(),

  email: z
    .string()
    .email()
    .optional(),
});

export const addAddressSchema = z.object({
  fullName: z.string().min(2),
  phone: z.string().regex(/^[6-9]\d{9}$/),
  street: z.string().min(3),
  city: z.string().min(2),
  state: z.string().min(2),
  country: z.string().optional().default("India"),
  pincode: z.string().regex(/^\d{6}$/),
  isDefault: z.boolean().optional(),
});