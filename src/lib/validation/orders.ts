import { z } from "zod";
import { ORDER_STATUS_VALUES } from "../../models/Order.ts";
import { normalizeWhatsAppNumber } from "../whatsapp/order-message.ts";
import { objectIdStringSchema } from "./auth.ts";

export const whatsappOrderCreateSchema = z
  .object({
    lines: z
      .array(
        z
          .object({
            productId: objectIdStringSchema,
            variantId: objectIdStringSchema,
            quantity: z.number().int().min(1).max(20),
          })
          .strict()
      )
      .min(1, "Your cart is empty.")
      .max(30),
    pincode: z
      .string()
      .trim()
      .regex(/^[1-9]\d{5}$/, "Please enter a valid 6-digit PIN code."),
    locale: z.enum(["en", "te"]).default("en"),
    idempotencyKey: z
      .string()
      .trim()
      .min(8)
      .max(120)
      .regex(/^[a-zA-Z0-9_-]+$/)
      .optional(),
    guestClientKey: z
      .string()
      .trim()
      .min(8)
      .max(120)
      .regex(/^[a-zA-Z0-9_-]+$/)
      .optional(),
  })
  .strict();

export const adminOrderPatchSchema = z
  .object({
    orderId: objectIdStringSchema,
    status: z.enum(ORDER_STATUS_VALUES).optional(),
    shippingPaise: z.number().int().min(0).max(500_000).optional(),
    deliveryConfirmed: z.boolean().optional(),
    courier: z.string().trim().max(100).nullable().optional(),
    trackingNo: z.string().trim().max(120).nullable().optional(),
    internalNotes: z.string().trim().max(2000).optional(),
    paymentStatus: z
      .enum(["pending", "created", "verified_manual", "paid", "failed", "refunded"])
      .optional(),
    paymentReference: z.string().trim().max(120).nullable().optional(),
  })
  .strict();

export const whatsappSettingsSchema = z
  .object({
    enabled: z.boolean(),
    businessNumber: z
      .string()
      .trim()
      .max(24)
      .nullable()
      .transform((val) => {
        if (!val || !val.trim()) return null;
        return normalizeWhatsAppNumber(val) ?? "__INVALID__";
      }),
    orderExpiryHours: z.number().int().min(1).max(720).default(48),
    greetingEn: z.string().trim().min(1).max(300),
    greetingTe: z.string().trim().min(1).max(400),
    closingEn: z.string().trim().min(1).max(400),
    closingTe: z.string().trim().min(1).max(500),
  })
  .strict()
  .superRefine((data, ctx) => {
    if (data.businessNumber === "__INVALID__") {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message:
          "Enter a valid Indian mobile number (with or without +91) or international WhatsApp number.",
        path: ["businessNumber"],
      });
    }
    if (data.enabled && (!data.businessNumber || data.businessNumber === "__INVALID__")) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Enter a valid business WhatsApp number before enabling WhatsApp ordering.",
        path: ["businessNumber"],
      });
    }
  });
