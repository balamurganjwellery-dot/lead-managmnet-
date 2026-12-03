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
  const timer = setTimeout(() => controller.abort(), 7000);

  const headers = {
    "User-Agent":
      "Mozilla/5.0 (Linux; Android 13) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Mobile Safari/537.36",
    Accept: "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
  };

  try {
    let res = await fetch(url, {
      method: "HEAD",
      redirect: "follow",
      signal: controller.signal,
      headers,
    });

    if (res.status === 405 || res.status === 403 || res.status === 400) {
      res = await fetch(url, {
        method: "GET",
        redirect: "follow",
        signal: controller.signal,
        headers,
      });
    }

    // 2xx, 3xx, or 403/429 WAF challenge means the website host is live
    if (
      res.ok ||
      (res.status >= 300 && res.status < 400) ||
      res.status === 403 ||
      res.status === 429
    ) {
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
