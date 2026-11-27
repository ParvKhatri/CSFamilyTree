import { chromium } from 'playwright';
import fs from 'fs';
import path from 'path';

async function capture() {
  const outDir = path.join(process.cwd(), 'public', 'tutorial');
  if (!fs.existsSync(outDir)) fs.mkdirSync(outDir, { recursive: true });

  const browser = await chromium.launch({
    channel: 'chrome',
    headless: true,
  });

  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 2,
    isMobile: true,
    hasTouch: true,
  });

  const page = await context.newPage();
  await page.goto('http://localhost:5173', { waitUntil: 'load' });
  
  // Wait 4.5s for splash screen to fully finish
  console.log('Waiting for splash screen...');
  await page.waitForTimeout(4500);

  // Click Hindi language button if presented
  const hiBtn = page.locator('button:has-text("हिन्दी")');
  if (await hiBtn.count() > 0) {
    await hiBtn.first().click();
    await page.waitForTimeout(1000);
  }

  // 1. Initial Screen: Real Mobile Screen showing "Me / आप" node in tree
  await page.screenshot({ path: path.join(outDir, 'step1.png') });
  console.log('Saved step1.png');

  // 2. Click the Me / आप node in tree to reveal (+) action buttons
  const nodeEl = page.locator('.react-flow__node').first();
  await nodeEl.click();
  await page.waitForTimeout(500);
  await page.screenshot({ path: path.join(outDir, 'step2.png') });
  console.log('Saved step2.png');

  // 3. Click the top (+) button (Add parent)
  const topPlus = page.locator('button[title*="Parent"], button[title*="Add Parent"]').first();
  if (await topPlus.count() > 0) {
    await topPlus.click();
    await page.waitForTimeout(600);
    await page.screenshot({ path: path.join(outDir, 'step3.png') });
    console.log('Saved step3.png');

    // Click Father / पिता
    const fatherBtn = page.locator('button:has-text("Father"), button:has-text("पिता")').first();
    if (await fatherBtn.count() > 0) {
      await fatherBtn.click();
      await page.waitForTimeout(600);
      await page.screenshot({ path: path.join(outDir, 'step4.png') });
      console.log('Saved step4.png');

      // Close modal
      const closeBtn = page.locator('button:has-text("×")').first();
      if (await closeBtn.count() > 0) {
        await closeBtn.click();
        await page.waitForTimeout(500);
      }
    }
  }

  // 4. Open Settings to show Export
  const settingsBtn = page.locator('button[title*="Settings"], button[title*="सेटिंग्स"]').first();
  if (await settingsBtn.count() > 0) {
    await settingsBtn.click();
    await page.waitForTimeout(600);
    await page.screenshot({ path: path.join(outDir, 'step5.png') });
    console.log('Saved step5.png');
  }

  await browser.close();
  console.log('Successfully captured all screenshots!');
}

capture().catch(console.error);
