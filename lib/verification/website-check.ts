export interface WebsiteCheckResult {
  reachable: boolean;
  statusCode?: number;
  finalUrl?: string;
  websiteStatus: "FOUND" | "BROKEN" | "NOT_FOUND";
}

function normalizeUrl(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  return `https://${trimmed}`;
}

export async function verifyWebsiteAvailability(
  rawUrl: string | null | undefined
): Promise<WebsiteCheckResult> {
  const url = normalizeUrl(rawUrl || "");
  if (!url) {
    return { reachable: false, websiteStatus: "NOT_FOUND" };
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 5000);

  try {
    let res = await fetch(url, {
      method: "HEAD",
      redirect: "follow",
      signal: controller.signal,
      headers: {
        "User-Agent": "ZNS-Lead-Tracker-Verifier/1.0",
      },
    });

    if (res.status === 405 || res.status === 403) {
      res = await fetch(url, {
        method: "GET",
        redirect: "follow",
        signal: controller.signal,
        headers: {
          "User-Agent": "ZNS-Lead-Tracker-Verifier/1.0",
        },
      });
    }

    if (res.ok || (res.status >= 300 && res.status < 400)) {
      return {
        reachable: true,
        statusCode: res.status,
        finalUrl: res.url || url,
        websiteStatus: "FOUND",
      };
    }

    return {
      reachable: false,
      statusCode: res.status,
      finalUrl: res.url || url,
      websiteStatus: "BROKEN",
    };
  } catch {
    return {
      reachable: false,
      websiteStatus: "BROKEN",
    };
  } finally {
    clearTimeout(timer);
  }
}
