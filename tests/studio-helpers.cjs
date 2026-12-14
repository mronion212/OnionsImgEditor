const { chromium } = require('playwright');

function launchEditorBrowser() {
  const executablePath = process.env.EDITOR_BROWSER_EXECUTABLE;
  return chromium.launch(executablePath
    ? { executablePath, headless: true, args: ['--disable-dev-shm-usage', '--disable-gpu'] }
    : { channel: 'msedge', headless: true });
}

async function openPresets(page) {
  const opener = page.locator('#more-presets');
  if (await opener.getAttribute('aria-expanded') === 'false') await opener.click();
}

async function choosePreset(page, preset) {
  await openPresets(page);
  await page.locator(`[data-preset="${preset}"]`).click();
}

async function openCustomSize(page) {
  await openPresets(page);
  const control = page.locator('.custom-size');
  if (!(await control.evaluate(node => node.open))) await control.locator('summary').click();
}

async function chooseExportFormat(page, format) {
  await page.locator(`.format-choices label:has(#format-${format})`).click();
}

module.exports = { launchEditorBrowser, openPresets, choosePreset, openCustomSize, chooseExportFormat };
