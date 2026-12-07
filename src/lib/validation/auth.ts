import { z } from "zod";

export const passwordPolicySchema = z
  .string()
  .min(8, "Password must be at least 8 characters")
  .max(128, "Password must not exceed 128 characters")
  .regex(/[A-Za-z]/, "Password must include at least one letter")
  .regex(/[0-9]/, "Password must include at least one number");

export const emailSchema = z
  .string()
  .trim()
  .toLowerCase()
  .email("Enter a valid email address")
  .max(180);

export const registerSchema = z
  .object({
    name: z.string().trim().min(2, "Name must be at least 2 characters").max(80),
    email: emailSchema,
    password: passwordPolicySchema,
    phone: z
      .string()
      .trim()
      .regex(/^[0-9+\-\s]{7,16}$/, "Enter a valid phone number")
      .optional()
      .or(z.literal("")),
    locale: z.enum(["en", "te"]).optional(),
  })
  .strict();

export const loginSchema = z
  .object({
    email: emailSchema,
    password: z.string().min(1, "Password is required").max(128),
  })
  .strict();

export const forgotPasswordSchema = z
  .object({
    email: emailSchema,
    locale: z.enum(["en", "te"]).optional(),
  })
  .strict();

export const resetPasswordSchema = z
  .object({
    token: z.string().trim().min(16).max(256).regex(/^[a-f0-9]+$/i),
    password: passwordPolicySchema,
  })
  .strict();

export const verifyEmailSchema = z
  .object({
    token: z.string().trim().min(16).max(256).regex(/^[a-f0-9]+$/i),
  })
  .strict();

export const updateProfileSchema = z
  .object({
    name: z.string().trim().min(2, "Name must be at least 2 characters").max(80),
    phone: z
      .string()
      .trim()
      .regex(/^[0-9+\-\s]{7,16}$/, "Enter a valid phone number")
      .optional()
      .or(z.literal("")),
  })
  .strict();

export const changePasswordSchema = z
  .object({
    currentPassword: z.string().max(128).optional().default(""),
    newPassword: passwordPolicySchema,
  })
  .strict();

export const addressSchema = z
  .object({
    label: z.string().trim().min(1).max(32).default("Home"),
    name: z.string().trim().min(2, "Recipient name is required").max(80),
    phone: z
      .string()
      .trim()
      .regex(/^[0-9+\-\s]{7,16}$/, "Enter a valid phone number"),
    line1: z.string().trim().min(3, "Address line 1 is required").max(160),
    line2: z.string().trim().max(160).optional().default(""),
    city: z.string().trim().min(2, "City is required").max(80),
    state: z.string().trim().min(2, "State is required").max(80),
    pincode: z
      .string()
      .trim()
      .regex(/^\d{6}$/, "Enter a valid 6-digit Indian pincode"),
    isDefault: z.boolean().optional().default(false),
  })
  .strict();

export const objectIdStringSchema = z
  .string()
  .trim()
  .regex(/^[a-f0-9]{24}$/i, "Invalid identifier");

export const cartAddSchema = z
  .object({
    productId: objectIdStringSchema,
    variantId: objectIdStringSchema,
    quantity: z.number().int().min(1).max(10),
  })
  .strict();

export const cartPatchSchema = z
  .object({
    productId: objectIdStringSchema,
    variantId: objectIdStringSchema,
    quantity: z.number().int().min(0).max(10).optional(),
    newVariantId: objectIdStringSchema.optional(),
  })
  .strict();

export const cartMergeSchema = z
  .object({
    lines: z.array(cartAddSchema).max(40),
  })
  .strict();

export const wishlistMutationSchema = z
  .object({
    productId: objectIdStringSchema,
  })
  .strict();

export const wishlistMergeSchema = z
  .object({
    productIds: z.array(objectIdStringSchema).max(60),
  })
  .strict();
