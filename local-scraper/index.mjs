import fs from "node:fs";
import path from "node:path";
import http from "node:http";
import { chromium } from "playwright";

// Load local .env if present
const envPath = path.join(process.cwd(), ".env");
if (fs.existsSync(envPath)) {
  for (const line of fs.readFileSync(envPath, "utf8").split(/\r?\n/)) {
    const idx = line.indexOf("=");
    if (idx > 0 && !line.startsWith("#")) {
      const k = line.slice(0, idx).trim();
      const v = line.slice(idx + 1).trim().replace(/^["']|["']$/g, "");
      if (!process.env[k]) process.env[k] = v;
    }
  }
}

const APP_URL = (process.env.ZNS_APP_URL || "http://localhost:3000").replace(
  /\/$/,
  ""
);
const SCRAPER_SECRET =
  process.env.LOCAL_SCRAPER_SECRET || "zns-local-scraper-dev";
const WORKER_ID = process.env.WORKER_ID || "windows-local-1";
const WORKER_NAME = process.env.WORKER_NAME || "Founder Windows PC";
const HEADLESS = process.env.HEADLESS !== "false";

let currentJobId = null;

async function apiGet(query) {
  const res = await fetch(`${APP_URL}/api/scraper/worker?${query}`, {
    headers: { "x-scraper-secret": SCRAPER_SECRET },
  });
  if (!res.ok) throw new Error(`Worker GET failed: ${res.status}`);
  return res.json();
}

async function apiPost(payload) {
  const res = await fetch(`${APP_URL}/api/scraper/worker`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-scraper-secret": SCRAPER_SECRET,
    },
    body: JSON.stringify(payload),
  });
  if (!res.ok) throw new Error(`Worker POST failed: ${res.status}`);
  return res.json();
}

async function isJobStopped(jobId) {
  try {
    const data = await apiGet(
      `workerId=${encodeURIComponent(WORKER_ID)}&workerName=${encodeURIComponent(
        WORKER_NAME
      )}&activeJobId=${encodeURIComponent(jobId)}`
    );
    return data.activeJobStatus === "STOPPED";
  } catch {
    return false;
  }
}

async function runMapsJob(job) {
  currentJobId = job.id;
  console.log(
    `[Scraper] Starting job ${job.id}: "${job.category}" in "${job.location}" (target ${job.targetCount})`
  );

  const browser = await chromium.launch({ headless: HEADLESS });
  const context = await browser.newContext({
    locale: "en-IN",
    viewport: { width: 1280, height: 850 },
    userAgent:
      "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36",
  });
  const page = await context.newPage();

  const seenUrls = new Set();
  const batch = [];
  let totalProcessed = 0;
  let totalFound = 0;

  try {
    await page.goto(job.manualMapsUrl, {
      waitUntil: "domcontentloaded",
      timeout: 30000,
    });
    await page.waitForTimeout(3500);

    // Check for CAPTCHA / automated traffic block — never bypass!
    const pageText = (await page.textContent("body").catch(() => "")) || "";
    if (
      /unusual traffic|not a robot|recaptcha|sorry\/index/i.test(pageText) ||
      page.url().includes("/sorry/")
    ) {
      await apiPost({
        jobId: job.id,
        status: "BLOCKED",
        errorMessage:
          "Google Maps displayed a CAPTCHA/traffic check. Open the Manual Google Maps Link to verify businesses directly.",
        logLine: "Blocked by CAPTCHA/rate limit; stopped safely without bypass.",
      });
      return;
    }

    const feedSelector = 'div[role="feed"]';
    const hasFeed = await page
      .waitForSelector(feedSelector, { timeout: 12000 })
      .then(() => true)
      .catch(() => false);

    if (!hasFeed) {
      await apiPost({
        jobId: job.id,
        status: "FAILED",
        errorMessage:
          "Could not load Google Maps results list. Use the Manual Google Maps Link to inspect.",
        logLine: "Results feed selector not found.",
      });
      return;
    }

    // Scroll feed to load up to targetCount listings
    let prevCount = 0;
    for (let s = 0; s < 15; s++) {
      const links = await page.$$('div[role="feed"] a[href*="/maps/place/"]');
      if (links.length >= job.targetCount) break;
      await page.evaluate((sel) => {
        const el = document.querySelector(sel);
        if (el) el.scrollBy(0, 1400);
      }, feedSelector);
      await page.waitForTimeout(1600);
      if (links.length === prevCount && s > 2) break;
      prevCount = links.length;
    }

    const placeLinks = await page.$$eval(
      'div[role="feed"] a[href*="/maps/place/"]',
      (els) =>
        Array.from(
          new Set(els.map((a) => a.getAttribute("href")).filter(Boolean))
        )
    );

    const targets = placeLinks.slice(0, job.targetCount);
    totalFound = targets.length;
    await apiPost({
      jobId: job.id,
      status: "RUNNING",
      totalFound,
      logLine: `Discovered ${totalFound} Google Maps listing(s). Extracting details...`,
    });

    for (const href of targets) {
      if (seenUrls.has(href)) continue;
      seenUrls.add(href);

      if (await isJobStopped(job.id)) {
        if (batch.length > 0) {
          await apiPost({
            jobId: job.id,
            status: "STOPPED",
            totalFound,
            totalProcessed,
            leads: batch.splice(0, batch.length),
            logLine: "Stopped by Founder; partial results saved.",
          });
        }
        return;
      }

      try {
        await page.goto(href, { waitUntil: "domcontentloaded", timeout: 25000 });
        await page.waitForTimeout(2000);

        const record = await page.evaluate(() => {
          const name =
            document.querySelector("h1")?.textContent?.trim() || "";
          const categoryBtn = document.querySelector(
            'button[jsaction*="category"]'
          );
          const category = categoryBtn?.textContent?.trim() || "";
          const phoneBtn = document.querySelector(
            'button[data-item-id^="phone:tel:"]'
          );
          const phone =
            phoneBtn
              ?.getAttribute("data-item-id")
              ?.replace("phone:tel:", "")
              .trim() ||
            phoneBtn?.textContent?.trim() ||
            "";
          const addrBtn = document.querySelector(
            'button[data-item-id="address"]'
          );
          const address =
            addrBtn
              ?.getAttribute("aria-label")
              ?.replace(/^Address:\s*/i, "")
              .trim() ||
            addrBtn?.textContent?.trim() ||
            "";
          const webLink = document.querySelector(
            'a[data-item-id="authority"]'
          );
          const websiteUrl = webLink?.getAttribute("href") || "";

          const ratingEl = document.querySelector(
            'div[role="main"] span[aria-hidden="true"]'
          );
          const ratingText = ratingEl?.textContent?.trim() || "";
          const rating = /^\d+(\.\d+)?$/.test(ratingText) ? ratingText : "";

          const reviewBtn = document.querySelector(
            'button[jsaction*="reviewChart"], span[aria-label*="reviews"]'
          );
          const reviewLabel =
            reviewBtn?.getAttribute("aria-label") ||
            reviewBtn?.textContent ||
            "";
          const revMatch = reviewLabel.replace(/,/g, "").match(/(\d+)/);
          const reviewCount = revMatch ? Number(revMatch[1]) : null;

          return {
            businessName: name,
            category,
            phone,
            address,
            websiteUrl,
            rating,
            reviewCount,
            googleMapsUrl: window.location.href,
          };
        });

        totalProcessed++;
        if (record.businessName && record.phone) {
          batch.push({
            ...record,
            city: job.location,
            state: job.state || "",
            sourceUrl: href,
          });
        }

        if (batch.length >= 5) {
          await apiPost({
            jobId: job.id,
            status: "RUNNING",
            totalFound,
            totalProcessed,
            leads: batch.splice(0, batch.length),
          });
        }
      } catch (err) {
        console.warn("[Scraper] Listing error:", err.message);
      }
    }

    await apiPost({
      jobId: job.id,
      status: "COMPLETED",
      totalFound,
      totalProcessed,
      leads: batch.splice(0, batch.length),
      logLine: `Completed job. Processed ${totalProcessed} of ${totalFound} listing(s).`,
    });
    console.log(`[Scraper] Job ${job.id} completed.`);
  } catch (err) {
    console.error(`[Scraper] Job ${job.id} failed:`, err);
    await apiPost({
      jobId: job.id,
      status: totalProcessed > 0 ? "PARTIAL" : "FAILED",
      totalFound,
      totalProcessed,
      leads: batch.splice(0, batch.length),
      errorMessage: err instanceof Error ? err.message : "Scraper error",
      logLine: `Error: ${err instanceof Error ? err.message : "Unknown"}`,
    });
  } finally {
    currentJobId = null;
    await browser.close();
  }
}

// Local health endpoint on port 4100
http
  .createServer((req, res) => {
    res.writeHead(200, { "Content-Type": "application/json" });
    res.end(
      JSON.stringify({
        ok: true,
        workerId: WORKER_ID,
        workerName: WORKER_NAME,
        appUrl: APP_URL,
        currentJobId,
      })
    );
  })
  .listen(4100, "127.0.0.1", () => {
    console.log(
      `[ZNS Local Scraper] Worker "${WORKER_NAME}" connected to ${APP_URL} (health: http://127.0.0.1:4100)`
    );
  });

async function pollLoop() {
  while (true) {
    try {
      if (!currentJobId) {
        const res = await apiGet(
          `workerId=${encodeURIComponent(
            WORKER_ID
          )}&workerName=${encodeURIComponent(WORKER_NAME)}`
        );
        if (res.job) {
          await runMapsJob(res.job);
        }
      }
    } catch (err) {
      console.warn("[ZNS Local Scraper] Poll warning:", err.message);
    }
    await new Promise((r) => setTimeout(r, 5000));
  }
}

pollLoop();
