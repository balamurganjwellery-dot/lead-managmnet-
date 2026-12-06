import {
  CALL_STATUS_VALUES,
  LEAD_STATUS_VALUES,
  USER_ROLE_VALUES,
  type CallStatusEnum,
  type LeadStatusEnum,
  type UserRoleEnum,
} from "@/lib/db/schema";

export { CALL_STATUS_VALUES, LEAD_STATUS_VALUES, USER_ROLE_VALUES };
export type { CallStatusEnum, LeadStatusEnum, UserRoleEnum };

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  operatorCode?: string | null;
  role: UserRoleEnum;
  isActive: boolean;
}

export const LEAD_STATUS_LABELS: Record<LeadStatusEnum, string> = {
  NEW: "New",
  NOT_CALLED: "Not Called",
  CALL_NOT_ANSWERED: "No Answer",
  INTERESTED: "Interested",
  MEETING_SCHEDULED: "Meeting Scheduled",
  FOLLOW_UP: "Follow-up",
  NOT_INTERESTED: "Not Interested",
  NO_WEBSITE: "No Website",
  HAS_WEBSITE: "Has Website",
  BROKEN_WEBSITE: "Broken Website",
  SOCIAL_MEDIA_ONLY: "Social Media Only",
  CONVERTED: "Converted",
  INVALID_LEAD: "Invalid Lead",
};

export const CALL_STATUS_LABELS: Record<CallStatusEnum, string> = {
  ANSWERED: "Answered",
  NOT_ANSWERED: "Not Answered",
  BUSY: "Busy",
  SWITCHED_OFF: "Switched Off",
  WRONG_NUMBER: "Wrong Number",
};

export interface LeadDTO {
  id: string;
  businessName: string;
  businessCategory: string;
  ownerName: string | null;
  phone: string;
  alternatePhone: string | null;
  city: string;
  address: string | null;
  googleMapsUrl: string | null;
  websiteUrl: string | null;
  websiteStatus: string;
  instagramUrl: string | null;
  facebookUrl: string | null;
  leadStatus: LeadStatusEnum;
  priority: string;
  notes: string | null;
  createdAt: string;
  updatedAt: string;
  assignedOperator?: {
    id: string;
    name: string;
    email: string;
  } | null;
  nextFollowUpDate?: string | null;
  lastRemarks?: string | null;
}

// Phase 1 legacy aliases kept for smooth component migration
export type UserRole = "FOUNDER" | "CO_FOUNDER" | "OPERATOR";
export type OnlinePresenceCategory =
  | "WEBSITE_AVAILABLE"
  | "NO_WEBSITE"
  | "INSTAGRAM_ONLY"
  | "FACEBOOK_ONLY"
  | "SOCIAL_MEDIA_ONLY"
  | "WEBSITE_AND_SOCIAL"
  | "NO_ONLINE_PRESENCE"
  | "NEEDS_REVIEW";
export type VerificationStatus =
  | "Found"
  | "Not Found"
  | "Multiple Matches"
  | "Needs Review"
  | "Search Failed"
  | "Not Searched";
export type ProfileConfirmationStatus = "Pending" | "Confirmed" | "Rejected";
export type WebsiteCondition =
  | "Good"
  | "Needs Improvement"
  | "Broken"
  | "No Website";
export type SocialActivity =
  | "Active"
  | "Inactive"
  | "Not Found"
  | "Not Reviewed";
export type BusinessOpportunity =
  | "New Website"
  | "Website Redesign"
  | "Website + Social Media"
  | "Not Sure";
export type CallOutcome =
  | "Answered"
  | "Not Answered"
  | "Busy"
  | "Switched Off"
  | "Wrong Number";
export type LeadStatus =
  | "New"
  | "Called"
  | "Interested"
  | "Follow-up"
  | "Meeting Fixed"
  | "Not Interested"
  | "Converted";

export interface TeamMember {
  id: string;
  name: string;
  email: string;
  phone: string;
  role: UserRole;
  avatarInitials: string;
}

export interface CallActivity {
  id: string;
  leadId: string;
  operatorId: string;
  operatorName: string;
  outcome: CallOutcome;
  leadStatus: LeadStatus;
  remarks: string;
  nextFollowUpDate?: string;
  createdAt: string;
}

export interface OnlinePresenceReview {
  websiteCondition: WebsiteCondition;
  instagramActivity: SocialActivity;
  facebookActivity: SocialActivity;
  opportunity: BusinessOpportunity;
  remarks: string;
  reviewedAt?: string;
  reviewedBy?: string;
}

export interface Lead {
  id: string;
  businessName: string;
  phoneNumber: string;
  category: string;
  location: string;
  googleMapsUrl?: string;
  websiteUrl?: string;
  websiteStatus: VerificationStatus;
  instagramUrl?: string;
  instagramStatus: VerificationStatus;
  instagramConfirmation: ProfileConfirmationStatus;
  facebookUrl?: string;
  facebookStatus: VerificationStatus;
  facebookConfirmation: ProfileConfirmationStatus;
  presenceCategory: OnlinePresenceCategory;
  leadStatus: LeadStatus;
  assignedOperatorId?: string;
  assignedDate?: string;
  nextFollowUpDate?: string;
  lastRemarks?: string;
  review: OnlinePresenceReview;
  callHistory: CallActivity[];
}
