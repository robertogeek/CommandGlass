import { test, expect, type BrowserContext, type Page } from '@playwright/test';

for (const viewport of [{ width: 1280, height: 800 }, { width: 2560, height: 720 }, { width: 800, height: 1100 }]) {
test(`themes sync and preserve layout at ${viewport.width}×${viewport.height}`, async ({ browser }, testInfo) => {
  let preference = 'CommandGlass';
  let automatic = 'RSI';
  let rejectWrite = false;
  async function mock(context: BrowserContext) {
    await context.route('**/api/**', async (route) => {
      const path = new URL(route.request().url()).pathname;
      if (path === '/api/theme') {
        if (route.request().method() === 'POST') {
          if (rejectWrite) return route.fulfill({ status: 500, json: {} });
          preference = route.request().postDataJSON().preference;
        }
        return route.fulfill({ json: { preference, theme: preference === 'Auto' ? automatic : preference } });
      }
      if (path === '/api/settings') return route.fulfill({ json: { lang: 'en' } });
      if (path === '/api/desktop') return route.fulfill({ json: {
        version: 'test', pairUrl: '', lanUrl: '', qrSvg: '<svg/>', gameDir: '', gameDirFound: false,
        dataDir: '', devices: [], status: { found: false, active: false, lastWriteAt: null }, uexConfigured: true,
      } });
      if (path === '/api/stream') return route.fulfill({
        contentType: 'text/event-stream', body: 'event: snapshot\ndata: {"state":null,"status":{"active":false}}\n\n',
      });
      return route.fulfill({ json: {} });
    });
  }
  const desktopContext = await browser.newContext({ viewport: { width: 1180, height: 850 } });
  const dashboardContext = await browser.newContext({ viewport });
  try {
    await mock(desktopContext);
    await mock(dashboardContext);
    const desktop = await desktopContext.newPage();
    const dashboard = await dashboardContext.newPage();
    const errors: string[] = [];
    for (const page of [desktop, dashboard]) page.on('pageerror', (error) => errors.push(error.message));
    await desktop.goto('/desktop.html');
    await dashboard.goto('/');
    await expect(desktop.getByRole('combobox', { name: 'Theme', exact: true })).toBeVisible();
    await expect(dashboard.locator('html')).toHaveAttribute('data-theme', 'CommandGlass');
    await dashboard.evaluate(() => document.fonts.ready);
    const geometry = (page: Page) => page.locator('.app, .topbar, .rail, .main, .statusbar, .brand, .org-logo').evaluateAll((nodes) =>
      nodes.map((node) => {
        const rect = node.getBoundingClientRect();
        const style = getComputedStyle(node);
        return { x: rect.x, y: rect.y, width: rect.width, height: rect.height, font: style.font, padding: style.padding };
      }));
    await dashboard.locator('.brand img').evaluate((img: HTMLImageElement) => img.decode());
    const baseline = await geometry(dashboard);
    // Compare against the original theme, including the original PNG's logo slots.
    await desktop.getByRole('combobox', { name: 'Theme', exact: true }).selectOption('RSI');
    await expect(dashboard.locator('html')).toHaveAttribute('data-theme', 'RSI');
    await dashboard.locator('.brand img').evaluate((img: HTMLImageElement) => img.decode());
    expect(await geometry(dashboard)).toEqual(baseline);
    for (const theme of ['Anvil', 'Grey', 'Drake']) {
      await desktop.getByRole('combobox', { name: 'Theme', exact: true }).selectOption(theme);
      for (const page of [desktop, dashboard]) {
        await expect(page.locator('html')).toHaveAttribute('data-theme', theme);
        await expect(page.locator('.org-logo').first()).toHaveAttribute('alt', theme === 'Grey' ? "Grey's Market" : theme);
        expect(await page.locator('.org-logo').first().getAttribute('src')).toContain('image/svg+xml');
        expect(await page.locator('html').evaluate((el) => getComputedStyle(el).getPropertyValue('--accent').trim())).toBe(
          theme === 'Anvil' ? '#54f3c2' : theme === 'Grey' ? '#a8df58' : '#efb35f',
        );
      }
      expect(await geometry(dashboard)).toEqual(baseline);
    }
    await dashboard.reload();
    await expect(dashboard.locator('html')).toHaveAttribute('data-theme', 'Drake');
    await desktop.screenshot({ path: testInfo.outputPath('desktop-drake.png'), fullPage: true });
    await dashboard.screenshot({ path: testInfo.outputPath('dashboard-drake.png'), fullPage: true });
    await desktop.getByRole('combobox', { name: 'Theme', exact: true }).selectOption('Auto');
    await expect(dashboard.locator('html')).toHaveAttribute('data-theme', 'RSI');
    automatic = 'Anvil';
    await expect(dashboard.locator('html')).toHaveAttribute('data-theme', 'Anvil');
    await expect(desktop.locator('html')).toHaveAttribute('data-theme', 'Anvil');
    rejectWrite = true;
    await desktop.getByRole('combobox', { name: 'Theme', exact: true }).selectOption('Drake');
    await expect(desktop.getByRole('alert')).toContainText('Could not save');
    await expect(desktop.locator('html')).toHaveAttribute('data-theme', 'Anvil');
    expect(errors).toEqual([]);
  } finally {
    await desktopContext.close();
    await dashboardContext.close();
  }
});
}
