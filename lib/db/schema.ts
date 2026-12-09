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
    state: text("state"),
    address: text("address"),
    googleMapsUrl: text("google_maps_url"),
    rating: text("rating"),
    reviewCount: integer("review_count"),
    websiteUrl: text("website_url"),
    websiteStatus: text("website_status").notNull().default("NOT_SEARCHED"),
    websiteHttpStatus: integer("website_http_status"),
    websiteTitle: text("website_title"),
    websiteMetaDescription: text("website_meta_description"),
    instagramUrl: text("instagram_url"),
    facebookUrl: text("facebook_url"),
    leadStatus: text("lead_status", { enum: LEAD_STATUS_VALUES })
      .notNull()
      .default("NEW"),
    priority: text("priority").notNull().default("MEDIUM"),
    opportunityReason: text("opportunity_reason"),
    suggestedMessage: text("suggested_message"),
    sourceUrl: text("source_url"),
    scrapingStatus: text("scraping_status").default("MANUAL"),
    campaignId: text("campaign_id"),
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
    index("leads_campaign_idx").on(table.campaignId),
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

export const CAMPAIGN_STATUS_VALUES = [
  "DRAFT",
  "QUEUED",
  "RUNNING",
  "COMPLETED",
  "PARTIAL",
  "FAILED",
  "STOPPED",
] as const;

export type CampaignStatusEnum = (typeof CAMPAIGN_STATUS_VALUES)[number];

export const campaigns = pgTable(
  "campaigns",
  {
    id: text("id").primaryKey(),
    campaignName: text("campaign_name").notNull(),
    category: text("category").notNull(),
    location: text("location").notNull(),
    state: text("state"),
    keywords: text("keywords"),
    websiteFilter: text("website_filter").notNull().default("ALL"),
    targetCount: integer("target_count").notNull().default(50),
    status: text("status", { enum: CAMPAIGN_STATUS_VALUES })
      .notNull()
      .default("QUEUED"),
    createdBy: text("created_by").references(() => users.id, {
      onDelete: "set null",
    }),
    createdAt: text("created_at").notNull(),
    updatedAt: text("updated_at").notNull(),
  },
  (table) => [
    index("campaigns_status_idx").on(table.status),
    index("campaigns_location_category_idx").on(table.location, table.category),
  ]
);

export const SCRAPING_JOB_STATUS_VALUES = [
  "QUEUED",
  "RUNNING",
  "COMPLETED",
  "PARTIAL",
  "FAILED",
  "STOPPED",
  "BLOCKED",
] as const;

export type ScrapingJobStatusEnum =
  (typeof SCRAPING_JOB_STATUS_VALUES)[number];

export const scrapingJobs = pgTable(
  "scraping_jobs",
  {
    id: text("id").primaryKey(),
    campaignId: text("campaign_id")
      .notNull()
      .references(() => campaigns.id, { onDelete: "cascade" }),
    status: text("status", { enum: SCRAPING_JOB_STATUS_VALUES })
      .notNull()
      .default("QUEUED"),
    totalFound: integer("total_found").notNull().default(0),
    totalProcessed: integer("total_processed").notNull().default(0),
    failedCount: integer("failed_count").notNull().default(0),
    errorMessage: text("error_message"),
    errorLogs: text("error_logs"), // JSON array of log strings
    manualMapsUrl: text("manual_maps_url"),
    startedAt: text("started_at"),
    completedAt: text("completed_at"),
    createdAt: text("created_at").notNull(),
    updatedAt: text("updated_at").notNull(),
  },
  (table) => [
    index("scraping_jobs_campaign_idx").on(table.campaignId),
    index("scraping_jobs_status_idx").on(table.status),
  ]
);

export const scraperWorkers = pgTable("scraper_workers", {
  id: text("id").primaryKey(),
  workerName: text("worker_name").notNull(),
  status: text("status").notNull().default("ONLINE"),
  lastHeartbeatAt: text("last_heartbeat_at").notNull(),
  capabilities: text("capabilities"),
  updatedAt: text("updated_at").notNull(),
});
