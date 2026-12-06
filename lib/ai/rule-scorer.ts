import type { WebsiteClassification } from "@/lib/verification/website-check";

export interface LeadOpportunityScore {
  priority: "HIGH" | "MEDIUM" | "LOW";
  opportunityReason: string;
  suggestedMessage: string;
}

export function scoreLeadOpportunity(params: {
  businessName: string;
  category: string;
  city: string;
  classification: WebsiteClassification;
  websiteTitle?: string | null;
  metaDescription?: string | null;
  rating?: string | null;
  reviewCount?: number | null;
}): LeadOpportunityScore {
  const { businessName, category, city, classification } = params;
  const ratingNote =
    params.rating && params.reviewCount
      ? ` (${params.rating}★ from ${params.reviewCount} Google reviews)`
      : "";

  switch (classification) {
    case "NO_WEBSITE":
      return {
        priority: "HIGH",
        opportunityReason: `No official website found for this ${category} in ${city}${ratingNote}. Strong opportunity for a mobile-friendly ZNS website + appointment/lead form.`,
        suggestedMessage: `Hello ${businessName} team, we noticed your ${category} in ${city} has great local presence on Google Maps${ratingNote}, but no dedicated website yet. At Zen Nova Solutions (ZNS), we build fast, mobile-first websites that help local patients/customers book directly. Would you like a quick 2-minute overview?`,
      };

    case "SOCIAL_ONLY":
      return {
        priority: "HIGH",
        opportunityReason: `Business relies only on social media links without an owned website${ratingNote}. High opportunity to convert social visitors into direct bookings.`,
        suggestedMessage: `Hi ${businessName} team, we saw your ${category} social profile in ${city}. Having your own Google-searchable website alongside social media helps capture customers searching directly on Google. Happy to share how ZNS can set this up simply—can we connect briefly?`,
      };

    case "BROKEN_INVALID":
      return {
        priority: "HIGH",
        opportunityReason: `Listed website URL returned an HTTP error or invalid URL${ratingNote}. Visitors clicking from Google Maps may hit a dead link.`,
        suggestedMessage: `Hello ${businessName} team, while reviewing local ${category} listings in ${city}, we noticed your listed website link appears unreachable right now. If you'd like help fixing or relaunching a reliable website, Zen Nova Solutions can help—would you like us to share details?`,
      };

    case "NEEDS_VERIFICATION":
      return {
        priority: "MEDIUM",
        opportunityReason: `Automated check timed out or met bot protection. Manual check recommended before pitching.`,
        suggestedMessage: `Hello ${businessName} team, we are reaching out from Zen Nova Solutions in ${city}. We help ${category} businesses improve their online lead capture and mobile website experience. Is there a good time for a quick call?`,
      };

    case "UNCLEAR":
      return {
        priority: "MEDIUM",
        opportunityReason: `Website responded with minimal metadata or thin content. Opportunity to improve SEO structure and clear call-to-action.`,
        suggestedMessage: `Hi ${businessName} team, we checked your website for ${city} and noticed there may be room to make your services and booking CTA clearer for mobile visitors. Would you be open to a short chat?`,
      };

    case "HAS_WEBSITE":
    default: {
      const missingMeta = !params.metaDescription;
      return {
        priority: "LOW",
        opportunityReason: missingMeta
          ? `Has an active website (${params.websiteTitle || "live"}), though meta description is missing for search snippets.`
          : `Has an active website (${params.websiteTitle || "live"}). Lower priority unless redesign or lead-capture optimization is needed.`,
        suggestedMessage: `Hello ${businessName} team, we saw your ${category} website in ${city}. At Zen Nova Solutions, we help established businesses boost conversion rates and local SEO. Let us know if you ever explore a refresh.`,
      };
    }
  }
}
