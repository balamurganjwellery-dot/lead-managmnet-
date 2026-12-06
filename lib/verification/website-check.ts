export type WebsiteClassification =
  | "NO_WEBSITE"
  | "HAS_WEBSITE"
  | "BROKEN_INVALID"
  | "SOCIAL_ONLY"
  | "UNCLEAR"
  | "NEEDS_VERIFICATION";

export interface WebsiteCrawlAnalysis {
  reachable: boolean;
  classification: WebsiteClassification;
  /** Backwards-compatible status field for existing UI components */
  websiteStatus: "FOUND" | "BROKEN" | "NOT_FOUND" | "NEEDS_REVIEW";
  statusCode?: number;
  finalUrl?: string;
  title?: string;
  metaDescription?: string;
  aboutSnippet?: string;
  services: string[];
  contactEmails: string[];
  contactPhones: string[];
  socialLinks: {
    instagram?: string;
    facebook?: string;
    whatsapp?: string;
  };
  note?: string;
}

function normalizeUrl(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  return `https://${trimmed}`;
}

function isSocialDomain(url: string): boolean {
  const lower = url.toLowerCase();
  return (
    lower.includes("instagram.com/") ||
    lower.includes("facebook.com/") ||
    lower.includes("fb.com/") ||
    lower.includes("wa.me/") ||
    lower.includes("linktr.ee/")
  );
}

function decodeHtmlEntities(input: string): string {
  return input
    .replace(/&amp;/gi, "&")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/\s+/g, " ")
    .trim();
}

function extractHtmlSignals(html: string): {
  title?: string;
  metaDescription?: string;
  aboutSnippet?: string;
  services: string[];
  contactEmails: string[];
  contactPhones: string[];
  socialLinks: { instagram?: string; facebook?: string; whatsapp?: string };
} {
  const titleMatch = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
  const title = titleMatch ? decodeHtmlEntities(titleMatch[1]).slice(0, 160) : undefined;

  const metaMatch =
    html.match(
      /<meta[^>]+name=["']description["'][^>]+content=["']([^"']+)["'][^>]*>/i
    ) ||
    html.match(
      /<meta[^>]+content=["']([^"']+)["'][^>]+name=["']description["'][^>]*>/i
    );
  const metaDescription = metaMatch
    ? decodeHtmlEntities(metaMatch[1]).slice(0, 260)
    : undefined;

  const headingMatches = [...html.matchAll(/<h[1-3][^>]*>([\s\S]*?)<\/h[1-3]>/gi)]
    .map((m) => decodeHtmlEntities(m[1].replace(/<[^>]+>/g, " ")))
    .filter((t) => t.length >= 3 && t.length <= 80);

  const services = Array.from(new Set(headingMatches)).slice(0, 8);

  const pMatches = [...html.matchAll(/<p[^>]*>([\s\S]*?)<\/p>/gi)]
    .map((m) => decodeHtmlEntities(m[1].replace(/<[^>]+>/g, " ")))
    .filter((t) => t.length >= 35 && t.length <= 280);
  const aboutSnippet = pMatches[0];

  const emails = Array.from(
    new Set(
      (
        html.match(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g) || []
      ).filter((e) => !e.endsWith(".png") && !e.endsWith(".jpg"))
    )
  ).slice(0, 4);

  const telMatches = [...html.matchAll(/href=["']tel:([^"']+)["']/gi)].map((m) =>
    m[1].trim()
  );
  const contactPhones = Array.from(new Set(telMatches)).slice(0, 4);

  const igMatch = html.match(/https?:\/\/(?:www\.)?instagram\.com\/[a-zA-Z0-9_.-]+/i);
  const fbMatch = html.match(/https?:\/\/(?:www\.)?facebook\.com\/[a-zA-Z0-9_.-]+/i);
  const waMatch = html.match(/https?:\/\/(?:wa\.me|api\.whatsapp\.com)\/[^\s"'<>]+/i);

  return {
    title,
    metaDescription,
    aboutSnippet,
    services,
    contactEmails: emails,
    contactPhones,
    socialLinks: {
      instagram: igMatch?.[0],
      facebook: fbMatch?.[0],
      whatsapp: waMatch?.[0],
    },
  };
}

export async function analyzePublicWebsite(params: {
  websiteUrl?: string | null;
  instagramUrl?: string | null;
  facebookUrl?: string | null;
}): Promise<WebsiteCrawlAnalysis> {
  const url = normalizeUrl(params.websiteUrl || "");
  const hasSocial = Boolean(params.instagramUrl || params.facebookUrl);

  if (!url) {
    if (hasSocial) {
      return {
        reachable: false,
        classification: "SOCIAL_ONLY",
        websiteStatus: "NOT_FOUND",
        services: [],
        contactEmails: [],
        contactPhones: [],
        socialLinks: {
          instagram: params.instagramUrl || undefined,
          facebook: params.facebookUrl || undefined,
        },
        note: "Business has social profile(s) but no standalone website URL.",
      };
    }
    return {
      reachable: false,
      classification: "NO_WEBSITE",
      websiteStatus: "NOT_FOUND",
      services: [],
      contactEmails: [],
      contactPhones: [],
      socialLinks: {},
      note: "No website URL listed.",
    };
  }

  if (isSocialDomain(url)) {
    return {
      reachable: true,
      classification: "SOCIAL_ONLY",
      websiteStatus: "NOT_FOUND",
      finalUrl: url,
      services: [],
      contactEmails: [],
      contactPhones: [],
      socialLinks: {
        instagram: url.toLowerCase().includes("instagram.com")
          ? url
          : params.instagramUrl || undefined,
        facebook: url.toLowerCase().includes("facebook.com")
          ? url
          : params.facebookUrl || undefined,
      },
      note: "Website field points to a social media page rather than an official domain.",
    };
  }

  try {
    new URL(url);
  } catch {
    return {
      reachable: false,
      classification: "BROKEN_INVALID",
      websiteStatus: "BROKEN",
      services: [],
      contactEmails: [],
      contactPhones: [],
      socialLinks: {},
      note: "Website URL syntax is invalid.",
    };
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 8000);

  const headers = {
    "User-Agent":
      "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36",
    Accept: "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
  };

  try {
    const res = await fetch(url, {
      method: "GET",
      redirect: "follow",
      signal: controller.signal,
      headers,
    });

    // Blocked or rate-limited sites must NOT be marked broken automatically.
    if (res.status === 403 || res.status === 429 || res.status === 401) {
      return {
        reachable: true,
        classification: "NEEDS_VERIFICATION",
        websiteStatus: "NEEDS_REVIEW",
        statusCode: res.status,
        finalUrl: res.url || url,
        services: [],
        contactEmails: [],
        contactPhones: [],
        socialLinks: {},
        note: `Website returned HTTP ${res.status} (bot protection/access restriction). Open manually to verify.`,
      };
    }

    if (res.status === 404 || res.status === 410 || res.status >= 500) {
      return {
        reachable: false,
        classification: "BROKEN_INVALID",
        websiteStatus: "BROKEN",
        statusCode: res.status,
        finalUrl: res.url || url,
        services: [],
        contactEmails: [],
        contactPhones: [],
        socialLinks: {},
        note: `Website returned HTTP ${res.status}.`,
      };
    }

    if (!res.ok) {
      return {
        reachable: false,
        classification: "NEEDS_VERIFICATION",
        websiteStatus: "NEEDS_REVIEW",
        statusCode: res.status,
        finalUrl: res.url || url,
        services: [],
        contactEmails: [],
        contactPhones: [],
        socialLinks: {},
        note: `Website returned unexpected HTTP ${res.status}.`,
      };
    }

    const html = (await res.text()).slice(0, 150_000);
    const signals = extractHtmlSignals(html);
    const hasContent = Boolean(
      signals.title || signals.metaDescription || signals.services.length > 0
    );

    return {
      reachable: true,
      classification: hasContent ? "HAS_WEBSITE" : "UNCLEAR",
      websiteStatus: hasContent ? "FOUND" : "NEEDS_REVIEW",
      statusCode: res.status,
      finalUrl: res.url || url,
      title: signals.title,
      metaDescription: signals.metaDescription,
      aboutSnippet: signals.aboutSnippet,
      services: signals.services,
      contactEmails: signals.contactEmails,
      contactPhones: signals.contactPhones,
      socialLinks: signals.socialLinks,
      note: hasContent
        ? "Public website responded with metadata."
        : "Website responded but little readable text/metadata was found.",
    };
  } catch (err) {
    const isAbort = err instanceof Error && err.name === "AbortError";
    return {
      reachable: false,
      classification: "NEEDS_VERIFICATION",
      websiteStatus: "NEEDS_REVIEW",
      services: [],
      contactEmails: [],
      contactPhones: [],
      socialLinks: {},
      note: isAbort
        ? "Website request timed out (8s). Needs manual verification."
        : "Could not reach website from server (DNS/TLS/network). Needs manual verification.",
    };
  } finally {
    clearTimeout(timer);
  }
}

/** Backwards-compatible wrapper used by existing routes */
export async function verifyWebsiteAvailability(
  rawUrl: string | null | undefined
) {
  return analyzePublicWebsite({ websiteUrl: rawUrl });
}
