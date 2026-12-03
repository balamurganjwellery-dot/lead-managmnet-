export interface LeadForAnalysis {
  id: string;
  businessName: string;
  businessCategory: string;
  city: string;
  phone: string;
  websiteUrl: string | null;
  instagramUrl: string | null;
  googleMapsUrl: string | null;
}

export interface GeneratedAIAnalysis {
  websiteSummary: string;
  instagramSummary: string;
  googleProfileSummary: string;
  businessOverview: string;
  onlinePresence: string;
  possibleImprovements: string[];
  servicesOffered: string[];
  tamilScript: string;
  englishScript: string;
  questions: string[];
  objections: { objection: string; answer: string }[];
  whatsappMessage: string;
  sourceMode: "gemini" | "public_rules";
}

async function fetchPublicWebsiteMeta(rawUrl: string | null): Promise<{
  found: boolean;
  summary: string;
  title: string | null;
  description: string | null;
}> {
  if (!rawUrl || !rawUrl.trim()) {
    return {
      found: false,
      summary: "Not Found",
      title: null,
      description: null,
    };
  }

  const url = /^https?:\/\//i.test(rawUrl.trim())
    ? rawUrl.trim()
    : `https://${rawUrl.trim()}`;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 5000);

  try {
    const res = await fetch(url, {
      method: "GET",
      redirect: "follow",
      signal: controller.signal,
      headers: { "User-Agent": "ZNS-Lead-Tracker-Analyzer/1.0" },
    });

    if (!res.ok) {
      return {
        found: false,
        summary: `Website returned HTTP ${res.status} (${url})`,
        title: null,
        description: null,
      };
    }

    const html = (await res.text()).slice(0, 60_000);
    const titleMatch = html.match(/<title[^>]*>([^<]{1,180})<\/title>/i);
    const descMatch =
      html.match(
        /<meta[^>]+name=["']description["'][^>]+content=["']([^"']{1,300})["']/i
      ) ||
      html.match(
        /<meta[^>]+content=["']([^"']{1,300})["'][^>]+name=["']description["']/i
      );

    const title = titleMatch ? titleMatch[1].replace(/\s+/g, " ").trim() : null;
    const description = descMatch
      ? descMatch[1].replace(/\s+/g, " ").trim()
      : null;

    return {
      found: true,
      summary: `Live (${res.url || url})${title ? ` — "${title}"` : ""}`,
      title,
      description,
    };
  } catch {
    return {
      found: false,
      summary: `Unreachable or broken (${url})`,
      title: null,
      description: null,
    };
  } finally {
    clearTimeout(timer);
  }
}

function buildRuleBasedAnalysis(
  lead: LeadForAnalysis,
  webMeta: Awaited<ReturnType<typeof fetchPublicWebsiteMeta>>
): GeneratedAIAnalysis {
  const category = lead.businessCategory || "local business";
  const city = lead.city || "your area";
  const igSummary = lead.instagramUrl ? lead.instagramUrl : "Not Found";
  const mapsSummary = lead.googleMapsUrl ? lead.googleMapsUrl : "Not Found";

  const hasWeb = webMeta.found;
  const hasIg = Boolean(lead.instagramUrl);
  const hasMaps = Boolean(lead.googleMapsUrl);

  const overviewParts = [
    `${lead.businessName} is a ${category}${lead.city ? ` in ${lead.city}` : ""}.`,
  ];
  if (webMeta.description) {
    overviewParts.push(`Website summary: ${webMeta.description}`);
  } else if (!hasWeb) {
    overviewParts.push("No active business website was found.");
  }

  const presenceParts = [
    `Website: ${webMeta.summary}.`,
    `Instagram: ${igSummary}.`,
    `Google Business Profile: ${mapsSummary}.`,
  ];

  const improvements: string[] = [];
  if (!hasWeb) {
    improvements.push(
      "Create a fast mobile-friendly website with WhatsApp & call booking."
    );
  } else {
    improvements.push(
      "Optimize website mobile speed, clear call-to-action, and lead capture."
    );
  }
  if (!hasIg) {
    improvements.push(
      "Set up and optimize an official Instagram business profile for local reach."
    );
  } else {
    improvements.push(
      "Link Instagram bio directly to a landing page or WhatsApp booking."
    );
  }
  if (!hasMaps) {
    improvements.push(
      "Claim and verify Google Business Profile with photos, timings, and reviews."
    );
  } else {
    improvements.push(
      "Improve Google Business Profile reviews and add website link."
    );
  }

  const services: string[] = [];
  if (!hasWeb) {
    services.push("New Mobile-First Business Website");
  } else {
    services.push("Website Redesign & Conversion Optimization");
  }
  if (!hasIg) {
    services.push("Instagram Business Setup & Content Branding");
  } else {
    services.push("Social Media Growth & Lead Generation");
  }
  services.push("Google Business Profile & Local SEO");

  const tamilScript = `Vanakkam! Naan Zen Nova Solutions-la irundhu pesuren. ${lead.businessName} (${category}) pathi Google-la paathom. Ungalukku ${
    hasWeb
      ? "ippo irukkura website-a innum mobile-friendly-a mathi neraya customer enquiries kondu vara"
      : "oru professional website illama irukku — WhatsApp booking-oda pudhu website setup panna"
  } mudiyum. Indha week 10 minutes free demo kaattalama?`;

  const englishScript = `Hello! I'm calling from Zen Nova Solutions. We noticed ${lead.businessName} in ${city}. ${
    hasWeb
      ? "We reviewed your current website and see an opportunity to improve mobile conversions and bring more local leads."
      : "Right now you don't have a dedicated website, which means local customers searching on Google may miss your business."
  } Can we share a quick 10-minute demo this week?`;

  const questions = [
    `How do most of your new ${category} customers currently find and contact you?`,
    hasWeb
      ? "Are you getting enough enquiries and WhatsApp bookings from your current website?"
      : "When customers search on Google in your area, where do they currently see your services?",
    "If we help you double your monthly enquiries, what service or offer would you highlight first?",
  ];

  const objections = [
    {
      objection: "We already get enough customers by word of mouth.",
      answer:
        "That's great! A clean website and Google profile simply make sure people who already hear about you can check your services and book on WhatsApp in 1 click.",
    },
    {
      objection: "What will it cost? / Too expensive.",
      answer:
        "We have starter packages built specifically for local businesses, and even 2–3 new customers usually recover the entire cost.",
    },
    {
      objection: "Send details on WhatsApp, I am busy right now.",
      answer:
        "Sure! I will send a short summary and sample work on WhatsApp right now. What time tomorrow works for a quick 5-minute call?",
    },
  ];

  const whatsappMessage = `Hello ${lead.businessName} team! 👋\n\nGreetings from *Zen Nova Solutions* ("We Give Vision to Your Brand").\n\nWe checked your online presence in ${city} and prepared a few simple ideas to help you get more local customer enquiries${
    !hasWeb ? " starting with a fast mobile website & WhatsApp booking" : ""
  }.\n\nMay I share 2 quick sample designs here?`;

  return {
    websiteSummary: webMeta.summary,
    instagramSummary: igSummary,
    googleProfileSummary: mapsSummary,
    businessOverview: overviewParts.join(" "),
    onlinePresence: presenceParts.join(" "),
    possibleImprovements: improvements,
    servicesOffered: services,
    tamilScript,
    englishScript,
    questions,
    objections,
    whatsappMessage,
    sourceMode: "public_rules",
  };
}

export async function analyzeLeadWithAI(
  lead: LeadForAnalysis
): Promise<GeneratedAIAnalysis> {
  const webMeta = await fetchPublicWebsiteMeta(lead.websiteUrl);
  const fallback = buildRuleBasedAnalysis(lead, webMeta);

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return fallback;
  }

  const prompt = `You are a sales strategist at Zen Nova Solutions ("We Give Vision to Your Brand").
Analyze this local business using ONLY the real verified facts below.
CRITICAL RULES:
- Never invent Instagram accounts, websites, or unverified facts.
- If a channel is "Not Found", state that clearly.
- Return valid JSON matching the exact schema.

Verified Facts:
- Business Name: ${lead.businessName}
- Category: ${lead.businessCategory || "Unspecified"}
- City/Location: ${lead.city || "Unspecified"}
- Website: ${webMeta.summary}
- Website Description: ${webMeta.description || "Not Found"}
- Instagram: ${lead.instagramUrl || "Not Found"}
- Google Business Profile: ${lead.googleMapsUrl || "Not Found"}

JSON schema:
{
  "businessOverview": "2-3 concise sentences",
  "onlinePresence": "2-3 sentences summarizing Website, Instagram, Google Profile",
  "possibleImprovements": ["3 short bullet strings"],
  "servicesOffered": ["3 ZNS services tailored to this business"],
  "tamilScript": "Simple natural Tanglish/Tamil cold-calling script (3-4 sentences)",
  "englishScript": "Simple polite English cold-calling script (3-4 sentences)",
  "questions": ["Question 1", "Question 2", "Question 3"],
  "objections": [
    {"objection": "...", "answer": "..."},
    {"objection": "...", "answer": "..."},
    {"objection": "...", "answer": "..."}
  ],
  "whatsappMessage": "Short friendly WhatsApp follow-up message from Zen Nova Solutions"
}`;

  try {
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(apiKey)}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: {
            responseMimeType: "application/json",
          },
        }),
      }
    );

    if (!res.ok) {
      return fallback;
    }

    const data = (await res.json()) as {
      candidates?: { content?: { parts?: { text?: string }[] } }[];
    };
    const rawText = data.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!rawText) return fallback;

    const parsed = JSON.parse(rawText) as Partial<GeneratedAIAnalysis>;
    return {
      websiteSummary: webMeta.summary,
      instagramSummary: lead.instagramUrl || "Not Found",
      googleProfileSummary: lead.googleMapsUrl || "Not Found",
      businessOverview: parsed.businessOverview || fallback.businessOverview,
      onlinePresence: parsed.onlinePresence || fallback.onlinePresence,
      possibleImprovements:
        Array.isArray(parsed.possibleImprovements) &&
        parsed.possibleImprovements.length > 0
          ? parsed.possibleImprovements.slice(0, 5)
          : fallback.possibleImprovements,
      servicesOffered:
        Array.isArray(parsed.servicesOffered) &&
        parsed.servicesOffered.length > 0
          ? parsed.servicesOffered.slice(0, 5)
          : fallback.servicesOffered,
      tamilScript: parsed.tamilScript || fallback.tamilScript,
      englishScript: parsed.englishScript || fallback.englishScript,
      questions:
        Array.isArray(parsed.questions) && parsed.questions.length > 0
          ? parsed.questions.slice(0, 3)
          : fallback.questions,
      objections:
        Array.isArray(parsed.objections) && parsed.objections.length > 0
          ? parsed.objections.slice(0, 4)
          : fallback.objections,
      whatsappMessage: parsed.whatsappMessage || fallback.whatsappMessage,
      sourceMode: "gemini",
    };
  } catch {
    return fallback;
  }
}
