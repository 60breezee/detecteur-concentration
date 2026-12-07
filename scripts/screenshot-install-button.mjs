import { chromium } from '@playwright/test';

const artifactsDir = '/opt/cursor/artifacts';
const viewportSize = { width: 390, height: 844 };
const deviceScaleFactor = 3;

// iPhone Safari User Agent
const iphoneUA = 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1';

async function takeScreenshots() {
  console.log('🚀 Starting browser with iPhone Safari UA...');
  const browser = await chromium.launch({
    args: [
      '--use-fake-ui-for-media-stream',
      '--use-fake-device-for-media-stream',
    ],
  });

  const context = await browser.newContext({
    viewport: viewportSize,
    deviceScaleFactor,
    userAgent: iphoneUA,
  });

  const page = await context.newPage();
  
  console.log('📱 Navigating to http://localhost:3000');
  await page.goto('http://localhost:3000', { waitUntil: 'networkidle' });
  
  await page.waitForTimeout(2000);
  
  console.log('📸 Taking screenshot with install button...');
  await page.screenshot({
    path: `${artifactsDir}/install-button-01-with-button.png`,
    fullPage: false,
  });

  // Click the install button to open the sheet
  console.log('🔘 Clicking install button...');
  const installButton = await page.locator('button[aria-label="Installer l\'app"]');
  await installButton.click();
  
  await page.waitForTimeout(500);
  
  console.log('📸 Taking screenshot with open sheet...');
  await page.screenshot({
    path: `${artifactsDir}/install-button-02-sheet-open.png`,
    fullPage: false,
  });

  await browser.close();
  console.log('✅ Screenshots complete!');
}

takeScreenshots().catch(console.error);
