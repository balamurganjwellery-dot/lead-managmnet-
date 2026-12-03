export interface DiscoveryCandidateResult {
  configured: boolean;
  provider?: "gemini" | "serper";
  websiteUrl?: string | null;
  instagramUrl?: string | null;
  facebookUrl?: string | null;
  status: "FOUND" | "NOT_FOUND" | "NEEDS_REVIEW" | "SEARCH_FAILED";
  message?: string;
}

export function isSearchProviderConfigured(): boolean {
  return Boolean(process.env.GEMINI_API_KEY || process.env.SERPER_API_KEY);
}

function extractUrlsFromText(text: string): {
  websiteUrl: string | null;
  instagramUrl: string | null;
  facebookUrl: string | null;
} {
  const urls = text.match(/https?:\/\/[^\s"'<>)\]]+/gi) || [];
  let websiteUrl: string | null = null;
  let instagramUrl: string | null = null;
  let facebookUrl: string | null = null;

  for (const raw of urls) {
    const clean = raw.replace(/[.,;]+$/, "");
    const lower = clean.toLowerCase();
    if (lower.includes("instagram.com/") && !instagramUrl) {
      instagramUrl = clean;
    } else if (lower.includes("facebook.com/") && !facebookUrl) {
      facebookUrl = clean;
    } else if (
      !lower.includes("google.com") &&
      !lower.includes("justdial.") &&
      !lower.includes("sulekha.") &&
      !lower.includes("indiamart.") &&
      !websiteUrl
    ) {
      websiteUrl = clean;
    }
  }

  return { websiteUrl, instagramUrl, facebookUrl };
}

async function discoverWithGemini(
  businessName: string,
  city: string,
  category: string
): Promise<DiscoveryCandidateResult> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return { configured: false, status: "SEARCH_FAILED" };
  }

  const prompt = `Find the official website URL, official Instagram profile URL, and official Facebook page URL for the local business "${businessName}" (${category}) in ${city}. Return only the exact URLs you find, or "none" if not found.`;

  const res = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(apiKey)}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        tools: [{ google_search: {} }],
      }),
    }
  );

  if (!res.ok) {
    return {
      configured: true,
      provider: "gemini",
      status: "SEARCH_FAILED",
      message: `Gemini API returned ${res.status}`,
    };
  }

  const data = (await res.json()) as {
    candidates?: { content?: { parts?: { text?: string }[] } }[];
  };
  const text =
    data.candidates?.[0]?.content?.parts?.map((p) => p.text || "").join("\n") ||
    "";

  const extracted = extractUrlsFromText(text);
  const anyFound = Boolean(
    extracted.websiteUrl || extracted.instagramUrl || extracted.facebookUrl
  );

  return {
    configured: true,
    provider: "gemini",
    ...extracted,
    status: anyFound ? "NEEDS_REVIEW" : "NOT_FOUND",
  };
}

async function discoverWithSerper(
  businessName: string,
  city: string,
  category: string
): Promise<DiscoveryCandidateResult> {
  const apiKey = process.env.SERPER_API_KEY;
  if (!apiKey) {
    return { configured: false, status: "SEARCH_FAILED" };
  }

  const res = await fetch("https://google.serper.dev/search", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-API-KEY": apiKey,
    },
    body: JSON.stringify({
      q: `${businessName} ${city} ${category}`,
      num: 8,
    }),
  });

  if (!res.ok) {
    return {
      configured: true,
      provider: "serper",
      status: "SEARCH_FAILED",
      message: `Serper API returned ${res.status}`,
    };
  }

  const data = (await res.json()) as {
    organic?: { link?: string }[];
  };
  const links = (data.organic || [])
    .map((o) => o.link || "")
    .filter(Boolean)
    .join("\n");

  const extracted = extractUrlsFromText(links);
  const anyFound = Boolean(
    extracted.websiteUrl || extracted.instagramUrl || extracted.facebookUrl
  );

  return {
    configured: true,
    provider: "serper",
    ...extracted,
    status: anyFound ? "NEEDS_REVIEW" : "NOT_FOUND",
  };
}

export async function discoverBusinessPresence(
  businessName: string,
  city: string,
  category: string
): Promise<DiscoveryCandidateResult> {
  if (process.env.GEMINI_API_KEY) {
    return discoverWithGemini(businessName, city, category);
  }
  if (process.env.SERPER_API_KEY) {
    return discoverWithSerper(businessName, city, category);
  }
  return {
    configured: false,
    status: "NOT_FOUND",
    message:
      "Set GEMINI_API_KEY or SERPER_API_KEY in Netlify environment variables to enable automatic web & social discovery.",
  };
}
