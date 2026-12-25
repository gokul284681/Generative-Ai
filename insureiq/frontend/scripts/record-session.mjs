import { chromium } from "playwright-core";
import fs from "node:fs";
import path from "node:path";

const FRONTEND_DIR = process.cwd();
const ROOT_DIR = path.resolve(FRONTEND_DIR, "..");
const WALKTHROUGH_DIR = path.join(ROOT_DIR, "documentation", "walkthrough");
const VIDEOS_DIR = path.join(WALKTHROUGH_DIR, "videos");
const SHOTS_DIR = path.join(WALKTHROUGH_DIR, "screenshots");

fs.mkdirSync(VIDEOS_DIR, { recursive: true });
fs.mkdirSync(SHOTS_DIR, { recursive: true });

for (const f of fs.readdirSync(VIDEOS_DIR)) {
  if (f.startsWith("page@") || f.endsWith(".webm")) {
    fs.unlinkSync(path.join(VIDEOS_DIR, f));
  }
}

const BASE_URL = process.env.INSUREIQ_FRONTEND_URL || "http://127.0.0.1:3000";

async function main() {
  const consoleErrors = [];
  const pageErrors = [];
  const stepsLog = [];

  const browser = await chromium.launch({
    channel: "msedge",
    headless: true,
    args: ["--use-gl=angle", "--use-angle=swiftshader"],
  });

  const context = await browser.newContext({
    viewport: { width: 1440, height: 900 },
    recordVideo: { dir: VIDEOS_DIR, size: { width: 1440, height: 900 } },
  });
  const page = await context.newPage();

  page.on("console", (msg) => {
    if (msg.type() === "error") consoleErrors.push(msg.text());
  });
  page.on("pageerror", (err) => pageErrors.push(err.message));

  async function snap(filename, label, waitMs = 1100) {
    await page.waitForTimeout(waitMs);
    await page.screenshot({ path: path.join(SHOTS_DIR, filename), fullPage: false });
    stepsLog.push({ step: label, url: page.url(), screenshot: filename });
  }

  // 1. Login Screen (Mickey Mouse)
  await page.goto(`${BASE_URL}/login`, { waitUntil: "networkidle" });
  await snap("01-login-mickey.png", "Login Screen (Mickey Mouse Welcome)");

  await page.click('button[type="submit"]');
  await page.waitForURL("**/dashboard", { timeout: 15000 });
  await page.waitForSelector("text=SUB-2026-1042", { timeout: 10000 });
  await snap("02-dashboard-dark.png", "Unified Overview Dashboard (Dark Theme)", 1400);

  // 2. Submission Management (Sinbad & Marina)
  await page.click('a[href="/submissions"]');
  await page.waitForLoadState("networkidle");
  await snap("03-submissions-sinbad.png", "Submission Management (Sinbad & Marina)", 1200);

  // 3. Three-Panel Document Processing Workspace (Tom & Jerry)
  await page.click('a[href="/documents/processing"]');
  await page.waitForLoadState("networkidle");
  await page.waitForTimeout(1000);
  // Click second document (SOV) to trigger discrepancy highlight
  const sovBtn = page.locator("button:has-text('SOV_Apex_ColdChain.pdf')");
  if (await sovBtn.count()) {
    await sovBtn.first().click();
  }
  await snap("04-document-processing-3panel.png", "3-Panel Document Processing & Evidence Highlighting (Tom & Jerry)", 1200);

  // 4. Quality Control & Exception Management (Jackie & Jade Chan & Uncle)
  await page.click('a[href="/quality-control"]');
  await page.waitForLoadState("networkidle");
  await snap("05-quality-control-jackie.png", "Quality Control Queue (Jackie Chan & Uncle)", 1100);

  await page.click('a[href="/exceptions"]');
  await page.waitForLoadState("networkidle");
  await snap("06-exceptions-jade.png", "Exception Management (Jade Chan)", 1100);

  // 5. Underwriting Workspace & Approval Centre (Marvel)
  await page.click('a[href="/underwriting"]');
  await page.waitForLoadState("networkidle");
  await snap("07-underwriting-marvel.png", "Underwriting Workspace (Iron Man & Marvel Panel)", 1200);

  await page.click('a[href="/approvals"]');
  await page.waitForLoadState("networkidle");
  await snap("08-approvals-captain-america.png", "Human-Only Approval Centre (Captain America)", 1100);

  // 6. Ben 10 AI Agent Command Centre + Live Execution
  await page.click('a[href="/ai-agents"]');
  await page.waitForLoadState("networkidle");
  await page.waitForTimeout(1000);
  const runBtn = page.locator("button:has-text('Execute')").first();
  if (await runBtn.count()) {
    await runBtn.click();
    await page.waitForTimeout(1200);
  }
  await snap("09-ai-agents-ben10.png", "AI Agent Command Centre & Live Execution (Ben 10 & Omnitrix)", 1200);

  // 7. InsureIQ AI Assistant RAG Chat (Aladdin / Genie / Carpet)
  await page.click('a[href="/assistant"]');
  await page.waitForLoadState("networkidle");
  const samplePrompt = page.locator("button:has-text('Explain the TIV variance')").first();
  if (await samplePrompt.count()) {
    await samplePrompt.click();
    await page.waitForSelector("text=Confidence:", { timeout: 10000 });
  }
  await snap("10-assistant-genie-rag.png", "InsureIQ AI Assistant Evidence-Grounded RAG (Genie & Carpet)", 1200);

  // 8. Analytics (Pink Panther)
  await page.click('a[href="/analytics"]');
  await page.waitForLoadState("networkidle");
  await snap("11-analytics-pink-panther.png", "Enterprise Analytics & Reports (Pink Panther)", 1100);

  // 9. Gamification & Learning (Pokémon)
  await page.click('a[href="/gamification"]');
  await page.waitForLoadState("networkidle");
  await snap("12-gamification-pokemon.png", "Gamification & Quality Academy (Pikachu & Eevee)", 1100);

  // 10. Character Gallery & 12 Zodiac Talismans
  await page.click('a[href="/characters"]');
  await page.waitForLoadState("networkidle");
  await snap("13-character-gallery-331.png", "Character Registry Gallery (331 Animated Characters / 9 Franchises)", 1200);

  // Open Tom Cat animated preview modal and test Celebration state
  const tomCard = page.locator("button:has-text('Tom Cat')").first();
  if (await tomCard.count()) {
    await tomCard.click();
    await page.waitForTimeout(400);
    const celBtn = page.getByRole("button", { name: "celebration", exact: true });
    if (await celBtn.count()) await celBtn.click();
    await snap("13b-tom-cat-animated-preview.png", "Tom Cat Animated Character State Previewer", 900);
    const closeBtn = page.getByRole("button", { name: "Close", exact: true });
    if (await closeBtn.count()) await closeBtn.click();
  }

  const talismansTab = page.locator("button:has-text('12 Chinese Zodiac Talismans')");
  if (await talismansTab.count()) {
    await talismansTab.click();
    await snap("14-talismans-catalogue.png", "12 Chinese Zodiac Talismans Artifact Catalogue", 1000);
  }

  // 11. Audit Trail & Light Theme Toggle Demo
  await page.click('a[href="/audit"]');
  await page.waitForLoadState("networkidle");
  await page.click('button[aria-label="Toggle light or dark theme"]');
  await snap("15-audit-trail-light.png", "Immutable Audit Trail (Light Theme)", 1100);

  const videoPath = await page.video().path();
  await context.close();
  await browser.close();

  const finalVideoPath = path.join(VIDEOS_DIR, "InsureIQ-Full-Platform-Session.webm");
  fs.renameSync(videoPath, finalVideoPath);

  const summary = {
    recorded_at: new Date().toISOString(),
    base_url: BASE_URL,
    video_file: finalVideoPath,
    video_size_bytes: fs.statSync(finalVideoPath).size,
    screenshots_count: stepsLog.length,
    console_errors_count: consoleErrors.length,
    page_errors_count: pageErrors.length,
    console_errors: consoleErrors,
    page_errors: pageErrors,
    steps: stepsLog,
  };
  fs.writeFileSync(
    path.join(WALKTHROUGH_DIR, "recording-summary.json"),
    JSON.stringify(summary, null, 2),
    "utf-8"
  );
  console.log(JSON.stringify(summary, null, 2));
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
