import { z } from "zod";

export const updateProfileSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Name must contain at least 2 characters")
    .max(50, "Name cannot exceed 50 characters")
    .regex(
      /^[a-zA-Z\s]+$/,
      "Name can contain only letters and spaces"
    ),

  email: z
    .string()
    .trim()
    .toLowerCase()
    .email("Invalid email address")
    .max(100, "Email is too long"),
});

export const changePasswordSchema = z
  .object({
    currentPassword: z
      .string()
      .min(1, "Current password is required"),

    newPassword: z
      .string()
      .min(8, "Password must contain at least 8 characters")
      .max(128, "Password is too long")
      .regex(/[A-Z]/, "Password must contain an uppercase letter")
      .regex(/[a-z]/, "Password must contain a lowercase letter")
      .regex(/[0-9]/, "Password must contain a number")
      .regex(
        /[^A-Za-z0-9]/,
        "Password must contain a special character"
      ),

    confirmPassword: z.string(),
  })
  .refine(
    (data) => data.newPassword === data.confirmPassword,
    {
      message: "Passwords do not match",
      path: ["confirmPassword"],
    }
  );

export const updateAddressSchema = z.object({
  fullName: z
    .string()
    .trim()
    .min(2)
    .max(50),

  phone: z
    .string()
    .trim()
    .regex(/^[6-9]\d{9}$/, "Invalid Indian phone number"),

  addressLine1: z
    .string()
    .trim()
    .min(5)
    .max(150),

  addressLine2: z
    .string()
    .trim()
    .max(150)
    .optional()
    .or(z.literal("")),

  city: z
    .string()
    .trim()
    .min(2)
    .max(50),

  state: z
    .string()
    .trim()
    .min(2)
    .max(50),

  postalCode: z
    .string()
    .trim()
    .regex(/^[1-9][0-9]{5}$/, "Invalid pincode"),

  country: z
    .string()
    .trim()
    .max(50)
    .default("India"),
});

