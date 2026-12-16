import { build } from 'esbuild';
import assert from 'node:assert/strict';

// Exercise the real monitor client in an isolated local page, with no account or external requests.
export async function verifyHistory(page, origin, output) {
  const { outputFiles } = await build({
    stdin: { resolveDir: process.cwd(), loader: 'tsx', contents: `
      import { createRoot } from 'react-dom/client';
      import Monitor from './app/monitor/MonitorClient';
      createRoot(document.getElementById('root')).render(<Monitor />);
    ` },
    bundle: true, write: false, jsx: 'automatic', define: { 'process.env.NODE_ENV': '"production"' },
    plugins: [{ name: 'synthetic-shell', setup(builder) {
      builder.onResolve({ filter: /^(next\/(navigation|link)|\.\.\/components\/(SiteHeader|SiteFooter|UpgradeButton)|@\/lib\/(access|supabase-browser)|@\/app\/context\/AuthContext)$/ },
        args => ({ path: args.path, namespace: 'fixture' }));
      builder.onLoad({ filter: /.*/, namespace: 'fixture' }, () => ({ contents: `
        const user = {};
        export const useAuth = () => ({ user, plan: 'pro', loading: false });
        export const useRouter = () => ({});
        export const getSupabaseBrowserClient = () => ({});
        export const getSafeSupabaseSession = async () => ({ access_token: 'synthetic' });
        export const isMasterAdmin = () => false;
        export default function Shell() { return null; }
      ` }));
    }}],
  });
  const items = [{ id: 'example', url: 'https://example.invalid/', frequency: 'weekly', latest_score: 50 }];
  const snapshots = [40, 50, 60].map((score, i) => ({ score, scanned_at: `2026-12-0${i+1}T12:00:00Z`, methodology_version: 'sample' }));
  let scans = 0, reads = 0, fail = false, empty = false;
  await page.route('**/api/**', route => {
    const path = new URL(route.request().url()).pathname;
    if (path === '/api/monitor') return route.fulfill({ json: { items } });
    if (path === '/api/monitor/example/scan') {
      scans++;
      items[0].latest_score = 60;
      return route.fulfill({ json: {} });
    }
    if (path === '/api/monitor/example/history') {
      reads++;
      return fail ? route.fulfill({ status: 503, json: {} }) : route.fulfill({ json: { snapshots: empty ? [] : snapshots.slice(0, scans ? 3 : 2) } });
    }
    return route.abort();
  });
  await page.goto(origin + '/sample-report', { waitUntil: 'networkidle' });
  const styles = await page.locator('link[rel=stylesheet]').evaluateAll(nodes => nodes.map(n => n.outerHTML).join(''));
  for (const width of [1280, 390, 320]) {
    scans = reads = 0;
    fail = empty = false;
    items[0].latest_score = 50;
    await page.setViewportSize({ width, height: 800 });
    await page.setContent(`<html><head>${styles}</head><body><div id="root"></div></body></html>`);
    await page.addScriptTag({ content: outputFiles[0].text });
    await page.locator('[title="Show history"]').click();
    const chart = page.locator('.monitor-chart-wrap');
    await chart.getByText(/last 2 scans/).waitFor();
    const scan = page.locator('.monitor-scan-btn');
    await scan.click();
    await chart.getByText(/last 3 scans/).waitFor();
    assert.equal(reads, 2);
    await chart.screenshot({ path: output + '/history-' + width + '.png' });
    fail = true;
    await scan.click();
    const retry = chart.getByRole('button', { name: 'Retry history' });
    await retry.waitFor();
    assert.doesNotMatch(await chart.innerText(), /No scans yet|last 3 scans/);
    assert.equal(await chart.locator('svg.monitor-sparkline').count(), 0);
    await page.locator('[title="Collapse"]').focus();
    await page.keyboard.press('Tab');
    // The remove control precedes the chart in the row.
    if (!await retry.evaluate(el => el === document.activeElement)) await page.keyboard.press('Tab');
    assert(await retry.evaluate(el => el.matches(':focus-visible')));
    assert(await chart.evaluate(el => el.scrollWidth <= el.clientWidth + 1));
    await chart.screenshot({ path: output + '/retry-' + width + '.png' });
    fail = false;
    await retry.press('Enter');
    await chart.getByText(/last 3 scans/).waitFor();
    assert.equal(scans, 2);
    assert.equal(reads, 4);
    await page.locator('[title="Collapse"]').click();
    await page.locator('[title="Show history"]').click();
    await chart.getByText(/last 3 scans/).waitFor();
    assert.equal(reads, 4);
    await page.locator('[title="Collapse"]').click();
    empty = true;
    await scan.click();
    await page.waitForLoadState('networkidle');
    assert.equal(reads, 4);
    await page.locator('[title="Show history"]').click();
    await chart.getByText(/No scans yet/).waitFor();
    assert.equal(reads, 5);
  }
}
