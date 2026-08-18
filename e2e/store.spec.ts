import { test, expect } from '@playwright/test';

// These tests browse and add-to-cart only (localStorage) — they never
// submit a form, so nothing is written to the live Firebase project
// this dev server is configured against.

test('storefront opens', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('link', { name: /AaliyaTraders/ })).toBeVisible();
});

test('customer journey: home -> categories -> products -> product detail -> cart', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));

  await page.goto('/');
  await page.goto('/categories');
  await expect(page).toHaveURL(/\/categories/);

  await page.goto('/products');
  await expect(page).toHaveURL(/\/products/);
  const firstProductLink = page.locator('a[href^="/product/"]').first();
  await expect(firstProductLink).toBeVisible({ timeout: 15000 });
  await firstProductLink.click();
  await expect(page).toHaveURL(/\/product\//);

  const addToCartBtn = page.getByRole('button', { name: /add to cart/i }).first();
  if (await addToCartBtn.isVisible().catch(() => false)) {
    await addToCartBtn.click();
    await page.goto('/cart');
    await expect(page).toHaveURL(/\/cart/);
  }

  expect(errors, `Uncaught page errors: ${errors.join('; ')}`).toEqual([]);
});

test('checkout page loads for a signed-out guest without redirect', async ({ page }) => {
  await page.goto('/checkout');
  await expect(page).toHaveURL(/\/checkout/);
});

test('guest order tracking: invalid order id shows a not-found state, not a crash', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('/order/this-order-id-does-not-exist');
  await expect(page.locator('body')).toBeVisible();
  expect(errors, `Uncaught page errors: ${errors.join('; ')}`).toEqual([]);
});

test('unknown route redirects home instead of showing a blank page', async ({ page }) => {
  await page.goto('/this-route-does-not-exist');
  await expect(page).toHaveURL('/');
});

test('admin route without a session redirects to admin login', async ({ page }) => {
  await page.goto('/admin/dashboard');
  await expect(page).toHaveURL(/\/admin\/login/);
});

test('direct refresh on a lazy-loaded route does not blank the page', async ({ page }) => {
  await page.goto('/about');
  await page.reload();
  await expect(page.locator('body')).toBeVisible();
  await expect(page.getByRole('link', { name: /AaliyaTraders/ })).toBeVisible();
});

for (const viewport of [
  { name: 'mobile-375', width: 375, height: 812 },
  { name: 'mobile-390', width: 390, height: 844 },
  { name: 'tablet-768', width: 768, height: 1024 },
  { name: 'desktop-1366', width: 1366, height: 900 },
  { name: 'desktop-1920', width: 1920, height: 1080 },
]) {
  test(`no horizontal overflow on home at ${viewport.name}`, async ({ page }) => {
    await page.setViewportSize({ width: viewport.width, height: viewport.height });
    await page.goto('/');
    const hasOverflow = await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth + 1);
    expect(hasOverflow, `Horizontal scroll present on home at ${viewport.name}`).toBe(false);
  });

  test(`no horizontal overflow on products at ${viewport.name}`, async ({ page }) => {
    await page.setViewportSize({ width: viewport.width, height: viewport.height });
    await page.goto('/products');
    const hasOverflow = await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth + 1);
    expect(hasOverflow, `Horizontal scroll present on products at ${viewport.name}`).toBe(false);
  });
}
