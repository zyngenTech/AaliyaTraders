import { test, expect } from '@playwright/test'; test('storefront opens',async({page})=>{await page.goto('/');await expect(page.getByText('AaliyaTraders')).toBeVisible();});
