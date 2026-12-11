/* global document, window */
/**
 * Captures the README screenshots from a running Admit One instance.
 *
 * Usage:
 *   npm run dev                 # in one terminal
 *   npm run screenshots         # in another
 *
 * Optional environment:
 *   BASE_URL, CHROMIUM_PATH, ADMIN_EMAIL, ADMIN_PASSWORD,
 *   SCREENSHOT_EMAIL, SCREENSHOT_PASSWORD
 *
 * The script signs in through the API (no login toast in the shots), adds a
 * couple of demo bookings when the database is empty, then captures desktop
 * and mobile views. It only writes demo data when BASE_URL is local.
 */
import { readFileSync, mkdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const env = readEnv(path.join(root, '.env'));

const BASE_URL = (process.env.BASE_URL ?? env.BASE_URL ?? 'http://localhost:4000').replace(
  /\/$/,
  '',
);
const OUTPUT_DIR = path.resolve(root, 'docs/screenshots');
const DEMO_EMAIL = process.env.SCREENSHOT_EMAIL ?? env.SCREENSHOT_EMAIL ?? 'maya@admitone.local';
const DEMO_PASSWORD = process.env.SCREENSHOT_PASSWORD ?? env.SCREENSHOT_PASSWORD ?? 'Backstage42!';
const ADMIN_EMAIL = process.env.ADMIN_EMAIL ?? env.ADMIN_EMAIL;
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD ?? env.ADMIN_PASSWORD;
const LOCAL = /^(localhost|127\.0\.0\.1)$/.test(new URL(BASE_URL).hostname);

function readEnv(file) {
  try {
    const values = {};
    for (const line of readFileSync(file, 'utf8').split('\n')) {
      const match = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
      if (match && !line.trim().startsWith('#')) {
        values[match[1]] = match[2].replace(/^["']|["']$/g, '');
      }
    }
    return values;
  } catch {
    return {};
  }
}

function findChromium() {
  const candidates = [
    process.env.CHROMIUM_PATH,
    '/usr/bin/chromium',
    '/usr/bin/chromium-browser',
    '/usr/bin/google-chrome',
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  ].filter(Boolean);
  return candidates[0];
}

async function api(pathname, { method = 'GET', body, token } = {}) {
  const headers = { Accept: 'application/json' };
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  if (token) headers.Authorization = `Bearer ${token}`;

  const response = await fetch(`${BASE_URL}${pathname}`, {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
  });

  const text = await response.text();
  let data = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = null;
  }

  return {
    status: response.status,
    data,
    setCookie: response.headers.get('set-cookie'),
  };
}

function refreshCookieFrom(setCookie) {
  if (!setCookie) return null;
  const [pair] = setCookie.split(';');
  const index = pair.indexOf('=');
  if (index < 0) return null;
  return { name: pair.slice(0, index), value: pair.slice(index + 1) };
}

async function signIn(email, password) {
  let result = await api('/api/auth/login', { method: 'POST', body: { email, password } });
  if (result.status === 409) {
    result = await api('/api/auth/register', {
      method: 'POST',
      body: { name: 'Maya Chen', email, password },
    });
  }
  if (result.status !== 200 && result.status !== 201) {
    throw new Error(`Could not sign in as ${email}: ${result.status}`);
  }
  return {
    token: result.data.data.accessToken,
    cookie: refreshCookieFrom(result.setCookie),
  };
}

async function ensureBooking(token) {
  const mine = await api('/api/bookings/me?limit=10', { token });
  if (mine.status === 200 && mine.data.data.length > 0) return;

  const events = await api('/api/events?limit=3');
  const first = events.data?.data?.[0];
  if (!first) return;

  await api(`/api/events/${first.id}/book`, { method: 'POST', token, body: { tickets: 2 } });
}

async function addSessionCookie(context, cookie) {
  if (!cookie) return;
  await context.addCookies([
    {
      name: cookie.name,
      value: cookie.value,
      url: BASE_URL,
      httpOnly: true,
      sameSite: 'Strict',
      secure: BASE_URL.startsWith('https://'),
    },
  ]);
}

async function settle(page) {
  await page.waitForLoadState('domcontentloaded');
  await page
    .waitForFunction(() => document.fonts.status === 'loaded', null, { timeout: 15_000 })
    .catch(() => {});
  await page.waitForTimeout(650);
}

async function main() {
  mkdirSync(OUTPUT_DIR, { recursive: true });

  const executablePath = findChromium();
  if (!executablePath) {
    throw new Error('No Chromium found. Set CHROMIUM_PATH to a Chrome/Chromium binary.');
  }

  const browser = await chromium.launch({ executablePath, headless: true });
  const demo = await signIn(DEMO_EMAIL, DEMO_PASSWORD);
  if (LOCAL) await ensureBooking(demo.token);

  const desktop = await browser.newContext({ viewport: { width: 1440, height: 1000 } });
  await addSessionCookie(desktop, demo.cookie);
  const page = await desktop.newPage();

  await page.goto(BASE_URL, { waitUntil: 'domcontentloaded' });
  await settle(page);
  await page.screenshot({ path: path.join(OUTPUT_DIR, 'home.png') });

  const firstEvent = page.locator('article button').first();
  if ((await firstEvent.count()) > 0) {
    await firstEvent.click();
    await page.waitForTimeout(450);
    await page.screenshot({ path: path.join(OUTPUT_DIR, 'booking.png') });
    await page.keyboard.press('Escape');
  }

  await page.goto(`${BASE_URL}/bookings`, { waitUntil: 'domcontentloaded' });
  await settle(page);
  await page.screenshot({ path: path.join(OUTPUT_DIR, 'bookings.png') });

  if (ADMIN_EMAIL && ADMIN_PASSWORD) {
    const admin = await signIn(ADMIN_EMAIL, ADMIN_PASSWORD);
    const adminContext = await browser.newContext({ viewport: { width: 1440, height: 1000 } });
    await addSessionCookie(adminContext, admin.cookie);
    const adminPage = await adminContext.newPage();
    await adminPage.goto(`${BASE_URL}/admin`, { waitUntil: 'domcontentloaded' });
    await settle(adminPage);
    await adminPage.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
    await adminPage.waitForTimeout(350);
    await adminPage.screenshot({ path: path.join(OUTPUT_DIR, 'admin.png') });
    await adminContext.close();
  } else {
    console.warn('ADMIN_EMAIL / ADMIN_PASSWORD missing; skipped the admin screenshot.');
  }

  const mobileContext = await browser.newContext({
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 2,
    isMobile: true,
    hasTouch: true,
  });
  await addSessionCookie(mobileContext, demo.cookie);
  const mobile = await mobileContext.newPage();
  await mobile.goto(BASE_URL, { waitUntil: 'domcontentloaded' });
  await settle(mobile);
  await mobile.screenshot({ path: path.join(OUTPUT_DIR, 'mobile-home.png') });

  await mobileContext.close();
  await desktop.close();
  await browser.close();

  // eslint-disable-next-line no-console
  console.log(`Screenshots written to ${path.relative(root, OUTPUT_DIR)}/`);
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
