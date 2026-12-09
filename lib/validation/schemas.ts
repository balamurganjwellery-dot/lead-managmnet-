import { z } from "zod";
import { CALL_STATUS_VALUES, LEAD_STATUS_VALUES } from "@/lib/db/schema";

const entityIdSchema = z
  .string()
  .trim()
  .regex(/^(?:[a-z]+_)?[0-9a-fA-F-]{36}$/, "Invalid ID format");

export const loginSchema = z.object({
  email: z.string().trim().email("Valid email is required").max(160),
  password: z.string().min(6, "Password is required").max(128),
});

export const createOperatorSchema = z.object({
  name: z.string().trim().min(2, "Name is required").max(100),
  email: z.string().trim().email("Valid email is required").max(160),
  phone: z.string().trim().max(30).optional().nullable(),
  password: z
    .string()
    .min(8, "Password must be at least 8 characters")
    .max(128),
});

export const toggleUserStatusSchema = z.object({
  userId: entityIdSchema,
  isActive: z.boolean(),
});

export const leadStatusSchema = z.enum(LEAD_STATUS_VALUES);
export const callStatusSchema = z.enum(CALL_STATUS_VALUES);

export const createLeadSchema = z.object({
  businessName: z.string().trim().max(200).optional().nullable(),
  businessCategory: z.string().trim().max(120).optional().nullable(),
  ownerName: z.string().trim().max(120).optional().nullable(),
  phone: z.string().trim().min(7).max(30),
  alternatePhone: z.string().trim().max(30).optional().nullable(),
  city: z.string().trim().max(120).optional().nullable(),
  address: z.string().trim().max(300).optional().nullable(),
  googleMapsUrl: z.string().trim().max(500).optional().nullable(),
  websiteUrl: z.string().trim().max(500).optional().nullable(),
  websiteStatus: z.string().trim().max(40).optional(),
  instagramUrl: z.string().trim().max(500).optional().nullable(),
  facebookUrl: z.string().trim().max(500).optional().nullable(),
  leadStatus: leadStatusSchema.optional(),
  priority: z.enum(["LOW", "MEDIUM", "HIGH"]).optional(),
  notes: z.string().trim().max(2000).optional().nullable(),
  assignToOperatorId: entityIdSchema.optional().nullable(),
});

export const assignLeadsSchema = z.object({
  operatorId: entityIdSchema,
  leadIds: z.array(entityIdSchema).min(1, "Select at least one lead"),
});

export const logCallSchema = z.object({
  callStatus: callStatusSchema,
  newLeadStatus: leadStatusSchema,
  callNotes: z.string().trim().max(2000).optional().nullable(),
  callDuration: z.number().int().min(0).max(86400).optional().nullable(),
  nextFollowUpDate: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .optional()
    .nullable(),
  nextFollowUpTime: z.string().trim().max(20).optional().nullable(),
});

export const createFollowUpSchema = z.object({
  leadId: entityIdSchema,
  followUpDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  followUpTime: z.string().trim().max(20).optional().nullable(),
  notes: z.string().trim().max(1000).optional().nullable(),
});

export const updateFollowUpSchema = z.object({
  followUpId: entityIdSchema,
  followUpDate: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .optional(),
  followUpTime: z.string().trim().max(20).optional().nullable(),
  notes: z.string().trim().max(1000).optional().nullable(),
  status: z.enum(["PENDING", "COMPLETED", "CANCELLED"]).optional(),
});

export const socialReviewSubmitSchema = z.object({
  platform: z.enum(["INSTAGRAM", "FACEBOOK"]),
  submittedUrl: z.string().trim().max(500).optional().nullable(),
  exists: z.boolean().default(true),
  reviewNotes: z.string().trim().max(1000).optional().nullable(),
});

export const socialReviewModerateSchema = z.object({
  reviewId: entityIdSchema,
  verificationStatus: z.enum(["APPROVED", "REJECTED"]),
  reviewNotes: z.string().trim().max(1000).optional().nullable(),
});

export const presenceReviewSchema = z.object({
  googleMapsUrl: z.string().trim().max(500).optional().nullable(),
  websitePresence: z.enum([
    "GOOD",
    "NEEDS_IMPROVEMENT",
    "BROKEN",
    "NO_WEBSITE",
  ]),
  businessProfileStatus: z.enum([
    "VERIFIED",
    "UNCLAIMED",
    "NOT_FOUND",
    "NEEDS_UPDATE",
  ]),
  reviewNotes: z.string().trim().max(1000).optional().nullable(),
});
