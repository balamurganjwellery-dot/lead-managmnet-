import {
  pgTable,
  text,
  integer,
  boolean,
  index,
  uniqueIndex,
} from "drizzle-orm/pg-core";

export const LEAD_STATUS_VALUES = [
  "NEW",
  "NOT_CALLED",
  "CALL_NOT_ANSWERED",
  "INTERESTED",
  "MEETING_SCHEDULED",
  "FOLLOW_UP",
  "NOT_INTERESTED",
  "NO_WEBSITE",
  "HAS_WEBSITE",
  "BROKEN_WEBSITE",
  "SOCIAL_MEDIA_ONLY",
  "CONVERTED",
  "INVALID_LEAD",
] as const;

export type LeadStatusEnum = (typeof LEAD_STATUS_VALUES)[number];

export const CALL_STATUS_VALUES = [
  "ANSWERED",
  "NOT_ANSWERED",
  "BUSY",
  "SWITCHED_OFF",
  "WRONG_NUMBER",
] as const;

export type CallStatusEnum = (typeof CALL_STATUS_VALUES)[number];

export const USER_ROLE_VALUES = ["FOUNDER", "OPERATOR"] as const;
export type UserRoleEnum = (typeof USER_ROLE_VALUES)[number];

export const users = pgTable(
  "users",
  {
    id: text("id").primaryKey(),
    name: text("name").notNull(),
    email: text("email").notNull().unique(),
    phone: text("phone"),
    operatorCode: text("operator_code").unique(),
    passwordHash: text("password_hash").notNull(),
    role: text("role", { enum: USER_ROLE_VALUES }).notNull().default("OPERATOR"),
    isActive: boolean("is_active").notNull().default(true),
    createdAt: text("created_at").notNull(),
    updatedAt: text("updated_at").notNull(),
  },
  (table) => [
    uniqueIndex("users_email_idx").on(table.email),
    index("users_role_active_idx").on(table.role, table.isActive),
  ]
);

export const sessions = pgTable(
  "sessions",
  {
    id: text("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    tokenHash: text("token_hash").notNull().unique(),
    expiresAt: text("expires_at").notNull(),
    createdAt: text("created_at").notNull(),
  },
  (table) => [
    uniqueIndex("sessions_token_hash_idx").on(table.tokenHash),
    index("sessions_user_id_idx").on(table.userId),
  ]
);

export const loginAttempts = pgTable("login_attempts", {
  id: text("id").primaryKey(),
  key: text("key").notNull().unique(),
  attempts: integer("attempts").notNull().default(0),
  lockedUntil: text("locked_until"),
  updatedAt: text("updated_at").notNull(),
});

export const leads = pgTable(
  "leads",
  {
    id: text("id").primaryKey(),
    businessName: text("business_name").notNull(),
    businessCategory: text("business_category").notNull(),
    ownerName: text("owner_name"),
    phone: text("phone").notNull(),
    alternatePhone: text("alternate_phone"),
    city: text("city").notNull(),
    address: text("address"),
    googleMapsUrl: text("google_maps_url"),
    websiteUrl: text("website_url"),
    websiteStatus: text("website_status").notNull().default("NOT_SEARCHED"),
    instagramUrl: text("instagram_url"),
    facebookUrl: text("facebook_url"),
    leadStatus: text("lead_status", { enum: LEAD_STATUS_VALUES })
      .notNull()
      .default("NEW"),
    priority: text("priority").notNull().default("MEDIUM"),
    notes: text("notes"),
    createdBy: text("created_by").references(() => users.id, {
      onDelete: "set null",
    }),
    createdAt: text("created_at").notNull(),
    updatedAt: text("updated_at").notNull(),
  },
  (table) => [
    index("leads_phone_idx").on(table.phone),
    index("leads_status_idx").on(table.leadStatus),
    index("leads_city_idx").on(table.city),
  ]
);

export const leadAssignments = pgTable(
  "lead_assignments",
  {
    id: text("id").primaryKey(),
    leadId: text("lead_id")
      .notNull()
      .references(() => leads.id, { onDelete: "cascade" }),
    operatorId: text("operator_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    assignedBy: text("assigned_by")
      .notNull()
      .references(() => users.id, { onDelete: "restrict" }),
    assignedAt: text("assigned_at").notNull(),
    isActive: boolean("is_active").notNull().default(true),
  },
  (table) => [
    index("lead_assignments_lead_active_idx").on(table.leadId, table.isActive),
    index("lead_assignments_operator_active_idx").on(
      table.operatorId,
      table.isActive
    ),
  ]
);

export const callHistory = pgTable(
  "call_history",
  {
    id: text("id").primaryKey(),
    leadId: text("lead_id")
      .notNull()
      .references(() => leads.id, { onDelete: "cascade" }),
    operatorId: text("operator_id")
      .notNull()
      .references(() => users.id, { onDelete: "restrict" }),
    callStatus: text("call_status", { enum: CALL_STATUS_VALUES }).notNull(),
    callNotes: text("call_notes"),
    callDuration: integer("call_duration"),
    calledAt: text("called_at").notNull(),
    createdAt: text("created_at").notNull(),
  },
  (table) => [
    index("call_history_lead_idx").on(table.leadId, table.calledAt),
    index("call_history_operator_idx").on(table.operatorId, table.calledAt),
  ]
);

export const leadStatusHistory = pgTable(
  "lead_status_history",
  {
    id: text("id").primaryKey(),
    leadId: text("lead_id")
      .notNull()
      .references(() => leads.id, { onDelete: "cascade" }),
    previousStatus: text("previous_status").notNull(),
    newStatus: text("new_status", { enum: LEAD_STATUS_VALUES }).notNull(),
    changedBy: text("changed_by")
      .notNull()
      .references(() => users.id, { onDelete: "restrict" }),
    changeReason: text("change_reason"),
    changedAt: text("changed_at").notNull(),
  },
  (table) => [index("lead_status_history_lead_idx").on(table.leadId)]
);

export const followUps = pgTable(
  "follow_ups",
  {
    id: text("id").primaryKey(),
    leadId: text("lead_id")
      .notNull()
      .references(() => leads.id, { onDelete: "cascade" }),
    assignedTo: text("assigned_to")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    followUpDate: text("follow_up_date").notNull(),
    followUpTime: text("follow_up_time"),
    notes: text("notes"),
    status: text("status", { enum: ["PENDING", "COMPLETED", "CANCELLED"] })
      .notNull()
      .default("PENDING"),
    createdAt: text("created_at").notNull(),
    updatedAt: text("updated_at").notNull(),
  },
  (table) => [
    index("follow_ups_assigned_date_idx").on(
      table.assignedTo,
      table.followUpDate,
      table.status
    ),
    index("follow_ups_lead_idx").on(table.leadId),
  ]
);

export const socialReviews = pgTable(
  "social_reviews",
  {
    id: text("id").primaryKey(),
    leadId: text("lead_id")
      .notNull()
      .references(() => leads.id, { onDelete: "cascade" }),
    platform: text("platform", { enum: ["INSTAGRAM", "FACEBOOK"] }).notNull(),
    submittedUrl: text("submitted_url"),
    verificationStatus: text("verification_status", {
      enum: ["PENDING", "APPROVED", "REJECTED", "NOT_FOUND"],
    })
      .notNull()
      .default("PENDING"),
    reviewNotes: text("review_notes"),
    reviewedBy: text("reviewed_by").references(() => users.id, {
      onDelete: "set null",
    }),
    submittedBy: text("submitted_by")
      .notNull()
      .references(() => users.id, { onDelete: "restrict" }),
    createdAt: text("created_at").notNull(),
    updatedAt: text("updated_at").notNull(),
  },
  (table) => [index("social_reviews_lead_idx").on(table.leadId, table.platform)]
);

export const onlinePresenceReviews = pgTable(
  "online_presence_reviews",
  {
    id: text("id").primaryKey(),
    leadId: text("lead_id")
      .notNull()
      .references(() => leads.id, { onDelete: "cascade" }),
    googleMapsUrl: text("google_maps_url"),
    websitePresence: text("website_presence").notNull(),
    businessProfileStatus: text("business_profile_status").notNull(),
    reviewNotes: text("review_notes"),
    reviewedBy: text("reviewed_by").references(() => users.id, {
      onDelete: "set null",
    }),
    submittedBy: text("submitted_by")
      .notNull()
      .references(() => users.id, { onDelete: "restrict" }),
    createdAt: text("created_at").notNull(),
    updatedAt: text("updated_at").notNull(),
  },
  (table) => [index("online_presence_reviews_lead_idx").on(table.leadId)]
);

export const aiAnalyses = pgTable(
  "ai_analyses",
  {
    id: text("id").primaryKey(),
    leadId: text("lead_id")
      .notNull()
      .unique()
      .references(() => leads.id, { onDelete: "cascade" }),
    websiteSummary: text("website_summary").notNull(),
    instagramSummary: text("instagram_summary").notNull(),
    googleProfileSummary: text("google_profile_summary").notNull(),
    businessOverview: text("business_overview").notNull(),
    onlinePresence: text("online_presence").notNull(),
    possibleImprovements: text("possible_improvements").notNull(), // JSON string[]
    servicesOffered: text("services_offered").notNull(), // JSON string[]
    tamilScript: text("tamil_script").notNull(),
    englishScript: text("english_script").notNull(),
    questions: text("questions").notNull(), // JSON string[]
    objections: text("objections").notNull(), // JSON {objection, answer}[]
    whatsappMessage: text("whatsapp_message").notNull(),
    sourceMode: text("source_mode").notNull().default("public_rules"),
    createdBy: text("created_by").references(() => users.id, {
      onDelete: "set null",
    }),
    createdAt: text("created_at").notNull(),
    updatedAt: text("updated_at").notNull(),
  },
  (table) => [uniqueIndex("ai_analyses_lead_idx").on(table.leadId)]
);

export const otpVerifications = pgTable(
  "otp_verifications",
  {
    id: text("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    purpose: text("purpose", { enum: ["LOGIN", "FORGOT_ID"] }).notNull(),
    otpHash: text("otp_hash").notNull(),
    attempts: integer("attempts").notNull().default(0),
    expiresAt: text("expires_at").notNull(),
    verifiedAt: text("verified_at"),
    createdAt: text("created_at").notNull(),
  },
  (table) => [index("otp_verifications_user_idx").on(table.userId, table.purpose)]
);

export const trustedDevices = pgTable(
  "trusted_devices",
  {
    id: text("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    deviceTokenHash: text("device_token_hash").notNull().unique(),
    deviceLabel: text("device_label"),
    lastSeenAt: text("last_seen_at").notNull(),
    createdAt: text("created_at").notNull(),
  },
  (table) => [
    uniqueIndex("trusted_devices_hash_idx").on(table.deviceTokenHash),
    index("trusted_devices_user_idx").on(table.userId),
  ]
);
