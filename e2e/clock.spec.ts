import { test, expect, type Page } from '@playwright/test';
import { waitForAppReady } from './helpers.ts';

/**
 * Passive wall clock (ADR 039).
 *
 * The clock is chrome, not content: it lives in the content footer on every
 * browse screen and in the player's controls overlay, which means it must be
 * visible exactly while the pause/play chrome is up and gone the moment the
 * channel plays. These specs prove both placements and the Appearance setting
 * end to end in Chromium, because the visibility rule is a mount/unmount
 * behaviour that only the real player exercises.
 */

test.describe.configure({ mode: 'serial' });

let page: Page;

test.beforeAll(async ({ browser }) => {
  const context = await browser.newContext({ viewport: { width: 1920, height: 1080 } });
  page = await context.newPage();
});

test.afterAll(async () => {
  await page.context().close();
});

/** First-run onboarding -> demo import -> Home. */
async function boot() {
  await page.goto('/');
  // The boot splash replaces the shell and ignores remote input (ADR 022), so
  // the first-run probe has to wait it out.
  await waitForAppReady(page);
  const getStarted = page.getByRole('button', { name: /Get Started/i });
  if (await getStarted.isVisible().catch(() => false)) {
    await page.keyboard.press('Enter');
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('ArrowRight');
    await page.keyboard.press('Enter');
  }
  await expect(page.getByText('Featured Live')).toBeVisible({ timeout: 15_000 });
}

test('the footer owns the clock on browse screens and the player owns it on the overlay', async () => {
  await boot();

  const footerClock = page.locator('[data-testid="content-footer"] [data-testid="clock"]');
  await expect(footerClock).toBeVisible();
  // 12-hour is the default, so the day period is part of the text.
  await expect(footerClock).toHaveText(/\d{1,2}:\d{2}\s*[AP]M/);

  await page.getByRole('button', { name: /Watch Now/i }).click();
  await expect(page.locator('video')).toBeVisible();

  // Channel playing: the footer is unmounted and the overlay has never shown.
  await expect(page.locator('[data-testid="content-footer"]')).toHaveCount(0);
  await expect(page.locator('[data-testid="player-clock"]')).toHaveCount(0);

  await page.keyboard.press('ArrowRight');
  const playerClock = page.locator('[data-testid="player-clock"]');
  await expect(playerClock).toBeVisible();
  await expect(playerClock).toHaveCSS('position', 'absolute');
  await expect(page.locator('[data-testid="player-clock-time"]')).toHaveText(
    /\d{1,2}:\d{2}\s*[AP]M/
  );

  // A second RIGHT closes the chrome, and the clock goes with it.
  await page.keyboard.press('ArrowRight');
  await expect(playerClock).toHaveCount(0);
});

test('the Appearance setting switches both clocks to 24-hour', async () => {
  await boot();

  await page.getByRole('button', { name: 'Settings' }).click();
  await expect(page.getByText('Settings & Configuration')).toBeVisible();
  await page.getByRole('button', { name: '24-hour' }).click();

  await expect(
    page.locator('[data-testid="content-footer"] [data-testid="clock"]')
  ).toHaveText(/^\d{2}:\d{2}$/);

  await page.getByRole('button', { name: 'Home' }).click();
  await expect(page.getByText('Featured Live')).toBeVisible({ timeout: 15_000 });
  await page.getByRole('button', { name: /Watch Now/i }).click();
  await expect(page.locator('video')).toBeVisible();
  await page.keyboard.press('ArrowRight');

  // No AM/PM anywhere in the overlay clock in 24-hour mode.
  await expect(page.locator('[data-testid="player-clock-time"]')).toHaveText(/^\d{2}:\d{2}$/);
});
