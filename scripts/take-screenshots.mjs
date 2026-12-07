import { chromium } from '@playwright/test';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const __dirname = dirname(fileURLToPath(import.meta.url));
const artifactsDir = '/opt/cursor/artifacts';

const viewportSize = { width: 390, height: 844 };
const deviceScaleFactor = 3;

async function takeWebScreenshots() {
  console.log('🚀 Starting browser...');
  const browser = await chromium.launch({
    args: [
      '--use-fake-ui-for-media-stream',
      '--use-fake-device-for-media-stream',
    ],
  });

  const context = await browser.newContext({
    viewport: viewportSize,
    deviceScaleFactor,
  });

  const page = await context.newPage();
  
  console.log('📱 Navigating to http://localhost:3000');
  await page.goto('http://localhost:3000', { waitUntil: 'networkidle' });
  
  // Wait for page to be ready
  await page.waitForTimeout(2000);
  
  console.log('📸 Taking home screenshot...');
  await page.screenshot({
    path: join(artifactsDir, 'pwa-01-home.png'),
    fullPage: false,
  });

  // Start session
  console.log('▶️  Starting session...');
  await page.click('button[data-testid="start"]');
  
  // Wait for camera to initialize and session to start
  await page.waitForTimeout(5000);
  
  console.log('📸 Taking active session screenshot...');
  await page.screenshot({
    path: join(artifactsDir, 'pwa-02-session-active.png'),
    fullPage: false,
  });

  // Wait a bit more to potentially trigger an alert
  await page.waitForTimeout(8000);
  
  console.log('📸 Taking alert screenshot (if present)...');
  await page.screenshot({
    path: join(artifactsDir, 'pwa-03-alert.png'),
    fullPage: false,
  });

  // Stop session
  console.log('⏹️  Stopping session...');
  await page.click('button[data-testid="stop"]');
  
  // Wait for summary to appear
  await page.waitForTimeout(3000);
  
  console.log('📸 Taking summary screenshot...');
  await page.screenshot({
    path: join(artifactsDir, 'pwa-04-summary.png'),
    fullPage: false,
  });

  await browser.close();
  console.log('✅ Web screenshots complete!');
}

async function takeExpoScreenshots() {
  console.log('🚀 Starting browser for Expo web...');
  const browser = await chromium.launch();

  const context = await browser.newContext({
    viewport: viewportSize,
    deviceScaleFactor,
  });

  const page = await context.newPage();
  
  console.log('📱 Navigating to http://localhost:8081');
  await page.goto('http://localhost:8081', { waitUntil: 'networkidle', timeout: 30000 });
  
  await page.waitForTimeout(3000);
  
  console.log('📸 Taking Expo home screenshot...');
  await page.screenshot({
    path: join(artifactsDir, 'expo-01-home.png'),
    fullPage: false,
  });

  // Navigate to history tab
  console.log('📊 Navigating to history...');
  const historyTab = await page.locator('text=Historique').first();
  await historyTab.click();
  await page.waitForTimeout(1500);
  
  console.log('📸 Taking history screenshot...');
  await page.screenshot({
    path: join(artifactsDir, 'expo-02-history.png'),
    fullPage: false,
  });

  // Navigate to settings tab
  console.log('⚙️  Navigating to settings...');
  const settingsTab = await page.locator('text=Réglages').first();
  await settingsTab.click();
  await page.waitForTimeout(1500);
  
  console.log('📸 Taking settings screenshot...');
  await page.screenshot({
    path: join(artifactsDir, 'expo-03-settings.png'),
    fullPage: false,
  });

  await browser.close();
  console.log('✅ Expo screenshots complete!');
}

const mode = process.argv[2];

if (mode === 'web') {
  takeWebScreenshots().catch(console.error);
} else if (mode === 'expo') {
  takeExpoScreenshots().catch(console.error);
} else {
  console.error('Usage: node take-screenshots.mjs [web|expo]');
  process.exit(1);
}
