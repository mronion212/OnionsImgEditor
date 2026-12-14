const { launchEditorBrowser, choosePreset, chooseExportFormat } = require('./studio-helpers.cjs');
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const path = require('node:path');

// Exercise the real UI: narrow phones, both layout boundaries and ultrawide screens.
(async () => {
  const browser = await launchEditorBrowser();
  const screenshots = process.env.EDITOR_SCREENSHOTS;
  try {
    if (screenshots) await fs.mkdir(screenshots, { recursive: true });
    const page = await browser.newPage();
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.goto('http://127.0.0.1:4173');
    const sprite = await page.request.get('http://127.0.0.1:4173/icons.svg');
    assert.equal(sprite.ok(), true);
    assert.deepEqual(await page.evaluate(text => {
      const icons = new DOMParser().parseFromString(text, 'image/svg+xml');
      if (icons.querySelector('parsererror')) return ['Invalid SVG sprite'];
      return [...document.querySelectorAll('svg use')].map(node => node.getAttribute('href').split('#')[1])
        .filter(id => !icons.getElementById(id));
    }, await sprite.text()), [], 'every visible UI icon resolves from the local sprite');
    const sizes = [[320,740],[390,844],[600,900],[601,900],[768,1024],[959,900],
      [960,900],[1024,768],[1199,900],[1200,800],[1536,960],[1920,1080],
      [2560,1080],[3440,1440],[5120,1440],[1920,600]];
    for (const language of ['en','nl']) {
      await page.selectOption('#language-select', language);
      for (const theme of ['dark','light']) {
        if (await page.locator('html').getAttribute('data-theme') !== theme) await page.locator('#theme-toggle').click();
        for (const [width,height] of sizes) {
          await page.setViewportSize({width,height});
          await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
          const layout = await page.evaluate(() => {
            const rect = selector => document.querySelector(selector).getBoundingClientRect();
            const shell = rect('.app-shell'), stage = rect('#stage'), board = rect('#artboard');
            const canvas = rect('.stage-card'), inspector = rect('.control-panel');
            const field = rect('.export-fields'), download = rect('#download-button');
            const controlOverflow = [...document.querySelectorAll('.preset-card,.stage-toolbar,.position-toolbar,.right-panel,.topbar-inner')]
              .filter(node => node.scrollWidth > node.clientWidth + 1).map(node => node.className);
            return {overflow:document.documentElement.scrollWidth > innerWidth, shellWidth:shell.width,
              boardWidth:board.width, boardHeight:board.height,
              boardContained:board.left >= stage.left && board.right <= stage.right + 1 && board.top >= stage.top && board.bottom <= stage.bottom + 1,
              controlOverflow, desktop:innerWidth>=960,
              aligned:Math.abs(canvas.top-inspector.top)<1 && Math.abs(canvas.bottom-inspector.bottom)<1,
              fieldsAligned:Math.abs(field.left-download.left)<1 && Math.abs(field.right-download.right)<1};
          });
          const label = `${language}/${theme} ${width}×${height}`;
          assert.equal(layout.overflow, false, label + ' has no page overflow');
          assert.deepEqual(layout.controlOverflow, [], label + ' has no clipped controls');
          assert.ok(layout.shellWidth <= 2201, label + ' keeps a bounded workspace');
          if (layout.desktop) assert.ok(layout.aligned, label + ' aligns canvas and inspector at both edges');
          assert.ok(layout.fieldsAligned, label + ' aligns format and export controls');
          assert.ok(layout.boardContained && layout.boardWidth > 0 && layout.boardHeight > 0, label + ' fits the canvas');
          if (screenshots && language === 'nl' && ((theme === 'dark' && [390,768,1024,1536,3440].includes(width)) || (theme === 'light' && width === 1536))) {
            await page.screenshot({path:path.join(screenshots,`${theme}-${width}.png`),fullPage:true});
          }
        }
      }
    }
    // The primary canvas action opens the same file chooser as the sidebar.
    await page.setViewportSize({width:1536,height:960});
    const chooserEvent = page.waitForEvent('filechooser');
    await page.locator('#canvas-upload').click();
    const chooser = await chooserEvent;
    const png = await page.evaluate(() => {
      const canvas = document.createElement('canvas');canvas.width=2400;canvas.height=1800;
      const ctx=canvas.getContext('2d');ctx.fillStyle='#466957';ctx.fillRect(100,100,2200,1600);
      ctx.fillStyle='#d8bb8d';ctx.fillRect(400,400,500,600);
      return canvas.toDataURL().split(',')[1];
    });
    await chooser.setFiles({name:'artwork.png',mimeType:'image/png',buffer:Buffer.from(png,'base64')});
    await page.waitForFunction(() => !document.querySelector('#preview-image').hidden);
    for (const [width,height] of [[390,844],[1024,768],[1280,800],[3440,1440]]) {
      await page.setViewportSize({width,height});
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false, 'loaded workspace never overflows while resizing');
      for (const preset of ['poster','season-poster','background','clearlogo','banner','icon','clearart','episode-hd','episode-sd']) {
        await choosePreset(page, preset);
        assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth),false,`${preset} at ${width}`);
        const dimensions = await page.locator('#artboard').boundingBox();
        assert.ok(dimensions.width > 0 && dimensions.height > 0, `${preset} remains visible at ${width}`);
      }
    }
    await choosePreset(page, 'season-poster');
    assert.equal(await page.locator('#season-stamp').isVisible(),true);
    await chooseExportFormat(page, 'jpeg');
    assert.equal(await page.locator('#jpeg-options').isVisible(),true);
    // Disclosure controls must be reachable and return focus when dismissed.
    const opener = page.locator('#more-presets');
    await opener.focus();
    await page.keyboard.press('Enter');
    assert.equal(await opener.getAttribute('aria-expanded'), 'true');
    await page.keyboard.press('Tab');
    assert.equal(await page.evaluate(() => document.activeElement.dataset.preset), 'poster');
    await page.keyboard.press('Escape');
    assert.equal(await opener.getAttribute('aria-expanded'), 'false');
    assert.equal(await opener.evaluate(el => document.activeElement === el), true);
    await choosePreset(page, 'season-poster');
    const visualPosition = page.locator('.position-choice');
    assert.equal(await visualPosition.count(), 6);
    const expected = ['top-left', 'top-center', 'top-right', 'bottom-left', 'bottom-center', 'bottom-right'];
    const labelBounds = async () => page.evaluate(() => {
      const r = document.querySelector('#artboard').getBoundingClientRect();
      const p = document.querySelector('#season-stamp').getBoundingClientRect();
      return { x: (p.left - r.left) / r.width, y: (p.top - r.top) / r.height, w: p.width / r.width };
    });
    for (const anchor of expected) {
      await page.locator(`.position-choice[data-anchor="${anchor}"]`).click();
      assert.equal(await page.locator('#stamp-position').inputValue(), anchor, 'visual anchor drives render position');
      const {x,y,w} = await labelBounds();
      if (anchor.endsWith('left')) assert.ok(x < .06, anchor);
      if (anchor.endsWith('center')) assert.ok(Math.abs(x + w / 2 - .5) < .02, anchor);
      if (anchor.endsWith('right')) assert.ok(x + w > .94, anchor);
      assert.equal(y < .5, anchor.startsWith('top'), anchor);
    }
    await page.locator('.position-choice[data-anchor="bottom-left"]').click();
    await page.keyboard.press('ArrowRight');
    assert.equal(await page.locator('#stamp-position').inputValue(), 'bottom-center');
    await page.locator('#season-stamp').focus();
    await page.keyboard.press('Shift+ArrowUp');
    assert.equal(await page.locator('#stamp-position').inputValue(), 'custom');
    assert.equal(await page.locator('input[name="label-position"]:checked').count(), 0);
    await page.selectOption('#language-select', 'en');
    assert.equal(await page.locator('#stamp-position').inputValue(), 'custom', 'localization preserves dragged placement');
    await page.locator('#auto-season-style').click();
    assert.equal(await page.locator('input[name="label-position"]:checked').count(), 1);
    await page.locator('#next-season').click();
    assert.equal(await page.locator('#season-number').inputValue(), '2');
    assert.match(await page.locator('#season-stamp').textContent(), /Season 2/);
    await page.locator('#toggle-guidelines').click();
    assert.equal(await page.locator('#guideline-link').isVisible(), true);
    await page.locator('#toggle-guidelines').press('Escape');
    assert.equal(await page.locator('#guideline-link').isVisible(), false);
    await page.locator('.checks-summary').focus();
    await page.keyboard.press('Space');
    assert.equal(await page.locator('#resolution-check').isVisible(), true);
    await page.locator('.checks-summary').click();
    await chooseExportFormat(page, 'jpeg');
    assert.equal(await page.locator('#jpeg-options').isVisible(), true);
    await choosePreset(page, 'clearlogo');
    assert.equal(await page.locator('#format-jpeg').isDisabled(), true);
    assert.equal(await page.locator('#format-png').isChecked(), true);
    await page.setViewportSize({width:390,height:844});
    const downloadBox = await page.locator('#download-button').boundingBox();
    assert.ok(downloadBox.y + downloadBox.height < 845 && downloadBox.y > 700, 'mobile keeps export on-screen');
    const replaceChooser = page.waitForEvent('filechooser');
    await page.locator('#replace-image').click();
    await (await replaceChooser).setFiles({name:'replacement.png',mimeType:'image/png',buffer:Buffer.from(png,'base64')});
    await page.waitForFunction(() => document.querySelector('#file-name').textContent === 'replacement.png');

    await page.locator('#remove-image').click();
    assert.equal(await page.locator('#canvas-upload').isVisible(),true);
    assert.equal(await page.locator('#download-button').isDisabled(),true);
    assert.deepEqual(errors,[]);
    console.log('PASS: 64 layouts across 320–5120 px, English/Dutch, light/dark, aligned canvas/inspector edges and export fields, 36 loaded preset layouts, accessible disclosures, six visual positions, free keyboard placement, mobile export and replace chooser.');
  } finally { await browser.close(); }
})().catch(error => { console.error(error);process.exitCode=1; });
