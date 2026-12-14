
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const path = require('node:path');

(async () => {
  const executablePath = process.env.EDITOR_BROWSER_EXECUTABLE;
  const browser = await chromium.launch(executablePath
    ? { executablePath, headless: true, args: ['--disable-dev-shm-usage', '--disable-gpu'] }
    : { channel: 'msedge', headless: true });
  try {
    const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
    const assetPage = await browser.newPage();
    const makeFile = async (jpeg = false) => Buffer.from(await assetPage.evaluate(async jpeg => {
      const canvas = document.createElement('canvas');
      canvas.width = 1920;
      canvas.height = 1080;
      const ctx = canvas.getContext('2d');
      ctx.fillStyle = '#294785';
      if (jpeg) ctx.fillRect(0, 0, canvas.width, canvas.height);
      else {
        ctx.fillRect(120, 200, 1500, 600);
        const faintPoint = ctx.createImageData(1, 1);
        faintPoint.data.set([10, 10, 10, 1]);
        ctx.putImageData(faintPoint, 0, 0);
      }
      const blob = await new Promise(resolve => canvas.toBlob(resolve, jpeg ? 'image/jpeg' : 'image/png'));
      return new Promise(resolve => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result.split(',')[1]);
        reader.readAsDataURL(blob);
      });
    }, jpeg), 'base64');
    const png = await makeFile();
    const jpeg = await makeFile(true);
    await assetPage.close();

    const errors = [];
    const workers = [];
    page.on('pageerror', error => errors.push(error.message));
    page.on('worker', worker => workers.push(worker.url()));
    await page.route(/\/app\.js(?:\?|$)/, async route => {
      const source = await fs.readFile(path.join(__dirname, '../src/app.js'), 'utf8');
      await route.fulfill({ contentType: 'text/javascript', body: source +
        '\nwindow.engineTest={state,exportImage,loadImage,choosePreset,presetById};' });
    });
    await page.addInitScript(() => {
      const encode = HTMLCanvasElement.prototype.toBlob;
      window.exportQueue = [];
      window.encodeCount = 0;
      HTMLCanvasElement.prototype.toBlob = function (callback, type, quality) {
        window.encodeCount++;
        return encode.call(this, blob => window.exportQueue.push({ callback, blob }), type, quality);
      };
      window.finishExport = (fail = false) => {
        const pending = window.exportQueue.shift();
        pending.callback(fail ? null : pending.blob);
      };
    });
    await page.goto(process.env.EDITOR_URL || 'http://127.0.0.1:4173');
    await page.evaluate(() => window.engineTest.choosePreset(window.engineTest.presetById('background')));
    const input = page.locator('#file-input');
    const downloadButton = page.locator('#download-button');
    const message = page.locator('#export-message');
    async function upload(name, mimeType, buffer) {
      await input.setInputFiles({ name, mimeType, buffer });
      await page.waitForFunction(name => window.engineTest.state.file?.name === name, name);
    }
    const alpha = () => page.evaluate(() => {
      const { hasTransparency, alphaBounds, framingBounds } = window.engineTest.state;
      return { hasTransparency, alphaBounds, framingBounds };
    });

    await upload('opaque.jpg', 'image/jpeg', jpeg);
    assert.equal((await alpha()).hasTransparency, false);
    assert.equal(workers.length, 0, 'JPEG signature takes the opaque path');

    await upload('alpha-with-jpeg-mime.jpg', 'image/jpeg', png);
    const expectedAlpha = {
      hasTransparency: true,
      alphaBounds: { left: 0, top: 0, right: 1620, bottom: 800 },
      framingBounds: { left: 120, top: 200, right: 1620, bottom: 800 }
    };
    assert.deepEqual(await alpha(), expectedAlpha, 'JPEG MIME alone must not skip the full alpha scan');
    assert.ok(workers.some(url => url.endsWith('/image-analysis-worker.js')));

    // Check the fallback still finds identical faint alpha without worker support.
    await page.evaluate(() => { window.savedBitmap = window.createImageBitmap; window.createImageBitmap = undefined; });
    await upload('fallback.png', 'image/png', png);
    assert.deepEqual(await alpha(), expectedAlpha);
    await page.evaluate(() => { window.createImageBitmap = window.savedBitmap; });

    // An import superseded while its alpha worker starts must never publish stale state.
    let releaseWorker, indicateWorker;
    const workerStarted = new Promise(resolve => { indicateWorker = resolve; });
    const workerGate = new Promise(resolve => { releaseWorker = resolve; });
    const workerPattern = '**/image-analysis-worker.js';
    await page.route(workerPattern, async route => {
      indicateWorker();
      await workerGate;
      await route.continue().catch(() => {});
    });
    const startPending = input.setInputFiles({ name: 'superseded.png', mimeType: 'image/png', buffer: png });
    try {
      await workerStarted;
      await startPending;
      assert.equal(await downloadButton.isDisabled(), true);
      await upload('replacement.jpg', 'image/jpeg', jpeg);
    } finally {
      releaseWorker();
      await page.unroute(workerPattern);
    }
    assert.equal(await page.locator('#file-name').textContent(), 'replacement.jpg');

    await upload('first.png', 'image/png', png);
    await downloadButton.click();
    await page.waitForFunction(() => window.exportQueue.length === 1);
    assert.equal(await downloadButton.isDisabled(), true);
    await page.evaluate(() => { window.engineTest.exportImage(); });
    assert.equal(await page.evaluate(() => window.encodeCount), 1, 'never start a second export while one is in flight');
    await upload('second.jpg', 'image/jpeg', jpeg);
    const updatedStatus = await message.textContent();
    const downloadA = page.waitForEvent('download');
    await page.evaluate(() => window.finishExport());
    assert.equal((await downloadA).suggestedFilename(), 'first-1920x1080.png');
    assert.equal(await page.locator('#file-name').textContent(), 'second.jpg');
    assert.equal(await message.textContent(), updatedStatus);
    assert.equal(await downloadButton.isEnabled(), true);

    await downloadButton.click();
    await page.waitForFunction(() => window.exportQueue.length === 1);
    await page.locator('#remove-image').click();
    const emptyStatus = await message.textContent();
    const downloadB = page.waitForEvent('download');
    await page.evaluate(() => window.finishExport());
    assert.equal((await downloadB).suggestedFilename(), 'second-1920x1080.png');
    assert.equal(await message.textContent(), emptyStatus);
    assert.equal(await downloadButton.isDisabled(), true);

    await upload('retry.png', 'image/png', png);
    await downloadButton.click();
    await page.waitForFunction(() => window.exportQueue.length === 1);
    await page.evaluate(() => window.finishExport(true));
    assert.match(await message.textContent(), /Export failed/);
    assert.equal(await downloadButton.isEnabled(), true);
    assert.deepEqual(errors, []);
    console.log('PASS: JPEG signature fast path, exact worker/fallback alpha, superseded analysis, single in-flight export, stable filenames after removal or replacement and recovery after failed encoding.');
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
