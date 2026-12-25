import { chromium } from 'playwright-core';
import { preview } from 'vite';
import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const VIDEOS_DIR = path.join(ROOT, 'docs', 'videos');
const SHOTS_DIR = path.join(ROOT, 'docs', 'screenshots');
fs.mkdirSync(VIDEOS_DIR, { recursive: true });
fs.mkdirSync(SHOTS_DIR, { recursive: true });

// Clean up any leftover temp Playwright video files
for (const f of fs.readdirSync(VIDEOS_DIR)) {
  if (f.startsWith('page@')) {
    fs.unlinkSync(path.join(VIDEOS_DIR, f));
  }
}

async function main() {
  const port = 4175;
  const server = await preview({
    root: ROOT,
    preview: { port, strictPort: true, host: '127.0.0.1' },
  });
  const baseUrl = `http://127.0.0.1:${port}/`;

  const consoleErrors = [];
  const pageErrors = [];

  try {
    const browser = await chromium.launch({
      channel: 'msedge',
      headless: true,
      args: ['--use-gl=angle', '--use-angle=swiftshader'],
    });

    // RECORDING 1: Full Platform Walkthrough (5 Flagship Screens + Dark Theme + Role Switching)
    const context1 = await browser.newContext({
      viewport: { width: 1440, height: 900 },
      recordVideo: { dir: VIDEOS_DIR, size: { width: 1440, height: 900 } },
    });
    const page1 = await context1.newPage();
    page1.on('console', (msg) => {
      if (msg.type() === 'error') consoleErrors.push(msg.text());
    });
    page1.on('pageerror', (err) => pageErrors.push(err.message));

    await page1.goto(baseUrl, { waitUntil: 'networkidle' });
    await page1.waitForTimeout(1400);
    await page1.screenshot({ path: path.join(SHOTS_DIR, '01-dashboard-light.png') });

    // Switch role to Underwriter then back to QC Reviewer
    await page1.selectOption('select[aria-label="Switch user role"]', 'underwriter');
    await page1.waitForTimeout(900);
    await page1.selectOption('select[aria-label="Switch user role"]', 'doc_processor');
    await page1.waitForTimeout(900);

    // Toggle Dark Theme for showcase
    await page1.click('button[aria-label*="Switch to dark theme"]');
    await page1.waitForTimeout(1000);
    await page1.screenshot({ path: path.join(SHOTS_DIR, '02-dashboard-dark.png') });

    // Navigate to Batch Processing Command Centre
    await page1.click('button:has-text("Batch Command Centre")');
    await page1.waitForTimeout(1400);
    await page1.click('button:has-text("Advance Processing Tick")');
    await page1.waitForTimeout(1000);
    await page1.screenshot({ path: path.join(SHOTS_DIR, '03-batch-command-centre.png') });

    // Navigate to AI Doc Workspace
    await page1.click('button:has-text("AI Doc Workspace")');
    await page1.waitForTimeout(1200);
    await page1.click('button:has-text("Cross-Doc Compare")');
    await page1.waitForTimeout(1100);
    await page1.screenshot({ path: path.join(SHOTS_DIR, '04-ai-doc-workspace.png') });

    // Navigate to QC Review Workspace
    await page1.click('button:has-text("QC Review Workspace")');
    await page1.waitForTimeout(1200);
    await page1.screenshot({ path: path.join(SHOTS_DIR, '05-qc-review-workspace.png') });

    // Navigate to Aria AI Assistant & Achievements
    await page1.click('button:has-text("Aria AI & Rewards")');
    await page1.waitForTimeout(1100);
    await page1.click('button:has-text("Explain $24.5k Loss Run discrepancy")');
    await page1.waitForTimeout(1200);
    await page1.screenshot({ path: path.join(SHOTS_DIR, '06-aria-ai-assistant.png') });

    await page1.click('button:has-text("Achievements (")');
    await page1.waitForTimeout(1300);
    await page1.screenshot({ path: path.join(SHOTS_DIR, '07-achievements-badges.png') });

    // Visit Workflow Designer & Analytics briefly
    await page1.click('button:has-text("AI Workflow Designer")');
    await page1.waitForTimeout(1000);
    await page1.click('button:has-text("Test Workflow Run")');
    await page1.waitForTimeout(1400);
    await page1.screenshot({ path: path.join(SHOTS_DIR, '08-workflow-designer.png') });

    const video1Path = await page1.video().path();
    await context1.close();

    const targetWebm1 = path.join(VIDEOS_DIR, 'IIU-Platform-Walkthrough.webm');
    fs.renameSync(video1Path, targetWebm1);

    // RECORDING 2: Focused AI Workspace + QC Audit + 3D Upload Deep-Dive (Light Theme)
    const context2 = await browser.newContext({
      viewport: { width: 1440, height: 900 },
      recordVideo: { dir: VIDEOS_DIR, size: { width: 1440, height: 900 } },
    });
    const page2 = await context2.newPage();
    page2.on('console', (msg) => {
      if (msg.type() === 'error') consoleErrors.push(msg.text());
    });
    page2.on('pageerror', (err) => pageErrors.push(err.message));

    await page2.goto(baseUrl, { waitUntil: 'networkidle' });
    await page2.click('button:has-text("3D Upload Centre")');
    await page2.waitForTimeout(1100);
    await page2.click('button:has-text("Simulate Sample PDF Drop")');
    await page2.waitForTimeout(1100);
    await page2.screenshot({ path: path.join(SHOTS_DIR, '09-upload-centre.png') });

    await page2.click('button:has-text("AI Doc Workspace")');
    await page2.waitForTimeout(1100);
    await page2.click('button:has-text("Accept Evidence (+15 XP)")');
    await page2.waitForTimeout(1000);
    await page2.click('button:has-text("Cross-Doc Compare")');
    await page2.waitForTimeout(1000);

    await page2.click('button:has-text("QC Review Workspace")');
    await page2.waitForTimeout(1000);
    await page2.fill(
      '#qc-comment',
      'Verified $142,500 against Harborline carrier loss run p.2 including open claim #CLM-5092.',
    );
    await page2.click('button:has-text("Accept Verified (+35 XP)")');
    await page2.waitForTimeout(1300);

    const video2Path = await page2.video().path();
    await context2.close();

    const targetWebm2 = path.join(VIDEOS_DIR, 'IIU-AI-Workspace-and-QC-DeepDive.webm');
    fs.renameSync(video2Path, targetWebm2);

    await browser.close();

    console.log(
      JSON.stringify(
        {
          status: 'ok',
          consoleErrors,
          pageErrors,
          videos: fs.readdirSync(VIDEOS_DIR),
          screenshots: fs.readdirSync(SHOTS_DIR),
        },
        null,
        2,
      ),
    );
  } finally {
    server.httpServer.close();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
