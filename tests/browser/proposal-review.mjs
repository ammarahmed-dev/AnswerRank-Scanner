import { build } from 'esbuild';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

export async function verifyProposal(page, origin, output) {
  const { outputFiles } = await build({
    stdin: { resolveDir: process.cwd(), loader: 'tsx', contents: `
      import { createRoot } from 'react-dom/client';
      import ProposalReview from './app/admin/ProposalReview';
      createRoot(document.getElementById('root')).render(<ProposalReview />);
    ` },
    bundle: true, write: false, jsx: 'automatic', define: { 'process.env.NODE_ENV': '"production"' },
  });
  await page.goto(origin + '/sample-report', { waitUntil: 'networkidle' });
  const styles = await page.evaluate(() => Array.from(document.styleSheets, s => Array.from(s.cssRules, r => r.cssText).join(' ')).join(' '));
  const css = await readFile('app/admin/proposal-review.css', 'utf8');
  for (const width of [1280, 390, 320]) {
    await page.setViewportSize({ width, height: 800 });
    await page.setContent(`<!doctype html><head><style>${styles} ${css}</style></head><body><main id="root" style="padding:16px;max-width:960px"></main></body>`);
    await page.addScriptTag({ content: outputFiles[0].text });
    await page.locator('summary').waitFor();
    await page.evaluate(() => document.fonts.ready);
    assert.ok(await page.locator('summary').evaluate(el => getComputedStyle(el).cursor === 'pointer' && getComputedStyle(el).fontFamily !== '"Times New Roman"'));
    let requests = 0;
    const count = () => requests++;
    page.on('request', count);
    await page.keyboard.press('Tab');
    assert.equal(await page.locator('summary:focus-visible').count(), 1);
    await page.keyboard.press('Enter');
    const boxes = page.getByRole('checkbox');
    const draft = page.getByRole('textbox');
    assert.equal(await boxes.count(), 1);
    await boxes.first().check();
    await boxes.nth(1).check();
    await page.getByRole('radio', { name: /Fixes Sprint/ }).check();
    await page.getByLabel(/Blank FAQ/).check();
    assert.equal(await draft.count(), 0);
    await page.getByLabel(/capacity/).check();
    assert.match(await draft.inputValue(), /FAQ validator/);
    assert.equal(await draft.isEditable(), false);
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth));
    await page.screenshot({ fullPage: true, path: output + '/proposal-' + width + '.png' });
    await page.getByLabel(/Broken internal/).check();
    assert.equal(await draft.count(), 0);
    await page.getByRole('radio', { name: /Foundation/ }).check();
    assert.equal(await page.getByLabel(/Blank FAQ/).isChecked(), false);
    await page.getByLabel(/Empty page title/).check();
    await page.getByLabel(/capacity/).check();
    assert.match(await draft.inputValue(), /AEO\/GEO Foundation/);
    await page.getByRole('button', { name: 'Reset review' }).click();
    assert.equal(await draft.count(), 0);
    assert.equal(await boxes.first().isChecked(), false);
    assert.equal(requests, 0);
    page.off('request', count);
  }
}
