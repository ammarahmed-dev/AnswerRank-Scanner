import { verifyProposal } from "./proposal-review.mjs";
import { verifyHistory } from "./monitor-history.mjs";
import { chromium } from 'playwright';
import ts from 'typescript';
import { spawn } from 'node:child_process';
import { readFile, readdir, mkdir, writeFile } from 'node:fs/promises';
import vm from 'node:vm';
import assert from 'node:assert/strict';

// Local built app, synthetic fixtures and intercepted valid submissions only.
// No production credentials, customer reports, analytics or test emails.
const origin = 'http://127.0.0.1:3044';
const path = '/services/aeo-geo-implementation';
const output = 'test-results/services';
await mkdir(output, { recursive: true });
const server = spawn(process.execPath, ['node_modules/next/dist/bin/next', 'start', '--hostname', '127.0.0.1', '--port', '3044'], {
  env: { PATH: process.env.PATH, NODE_ENV: 'production', NEXT_TELEMETRY_DISABLED: '1' },
  stdio: ['ignore', 'pipe', 'pipe'],
});
let serverLog = '';
server.stdout.on('data', data => { serverLog += data; });
server.stderr.on('data', data => { serverLog += data; });
let browser;
let page;
const errors = [];
const checks = [];
const pause = ms => new Promise(resolve => setTimeout(resolve, ms));
async function until(check, label) {
  for (let i = 0; i < 100; i++) {
    if (await check()) return;
    await pause(100);
  }
  throw new Error(`Timed out: ${label}`);
}
async function screenshot(name, fullPage = false) {
  if (fullPage) await page.evaluate(() => window.scrollTo(0, 0));
  await page.screenshot({ path: `${output}/${name}.png`, fullPage, animations: 'disabled' });
}
async function noOverflow() {
  const overflow = await page.evaluate(() => ({
    viewport: innerWidth, width: document.documentElement.scrollWidth,
    elements: document.documentElement.scrollWidth <= innerWidth + 1 ? [] : [...document.querySelectorAll('body *')].filter(el => el.getBoundingClientRect().right > innerWidth + 1 && getComputedStyle(el).position !== 'fixed').slice(0, 8).map(el => ({ tag: el.tagName, className: el.className, right: el.getBoundingClientRect().right })),
  }));
  assert(overflow.width <= overflow.viewport + 1, 'Horizontal overflow: ' + JSON.stringify(overflow));
}
async function funnelEvents() {
  return page.evaluate(() => (window.dataLayer || []).filter(item => item && ['scan_start', 'scan_complete', 'service_cta_click', 'service_form_start', 'service_lead_saved'].includes(item.event)));
}
async function goto(url) {
  await page.goto(origin + url, { waitUntil: 'networkidle' });
}
try {
  await until(async () => {
    if (server.exitCode !== null) throw new Error(`Server exited: ${serverLog}`);
    try { return (await fetch(origin + path)).ok; } catch { return false; }
  }, 'local server');
  browser = await chromium.launch();
  const context = await browser.newContext({ viewport: { width: 1280, height: 900 }, reducedMotion: 'reduce', serviceWorkers: 'block' });
  await context.route('**/*', route => new URL(route.request().url()).origin === origin ? route.continue() : route.abort());
  page = await context.newPage();
  page.setDefaultTimeout(10000);
  page.on('pageerror', error => errors.push(error.message));
  await goto(path + '?source=report');
  assert.match(await page.title(), /AEO.*GEO.*Implementation/i);
  assert.equal(await page.locator('h1').innerText(), 'Make your website clearer for AI search and your buyers.');
  assert.equal(await page.locator('link[rel="canonical"]').getAttribute('href'), 'https://www.aeocheck.co' + path);
  assert.equal(await page.locator('.services-package').count(), 3);
  await noOverflow();
  await screenshot('services-desktop', true);
  checks.push('Desktop page, canonical, packages and overflow');

  // Ordinary disclosure links keep native Tab navigation.
  {
    const trigger = page.getByRole('button', { name: 'Features', exact: true });
    const panel = page.locator('.nav-features-dropdown');
    const links = panel.getByRole('link');
    const expanded = async open => {
      await until(async () => await trigger.getAttribute('aria-expanded') === String(open) &&
        await panel.isVisible() === open, 'Features disclosure state');
    };
    await trigger.hover();
    await expanded(true);
    await trigger.click();
    await expanded(true);
    assert.equal(await trigger.getAttribute('aria-controls'), await panel.getAttribute('id'));
    await trigger.click();
    await expanded(false);
    await page.mouse.move(5, 560);
    await trigger.press('Enter');
    await page.keyboard.press('Tab');
    assert.equal(await links.count(), 5);
    assert(await links.first().evaluate(el => el.matches(':focus-visible') && getComputedStyle(el).outlineStyle !== 'none'));
    await screenshot('features-focus');
    await page.keyboard.press('Escape');
    await expanded(false);
    assert(await trigger.evaluate(el => el === document.activeElement));
    await trigger.press('Space');
    for (let i = 0; i < 6; i++) await page.keyboard.press('Tab');
    await expanded(false);
    assert(await page.locator('.site-nav a[href="/blog"]').evaluate(el => el === document.activeElement));
    await trigger.hover();
    await expanded(true);
    await page.keyboard.press('Escape');
    await expanded(false);
    assert(await page.locator('.site-nav a[href="/blog"]').evaluate(el => el === document.activeElement));
    await page.mouse.move(5, 560);
    await trigger.click();
    await page.mouse.click(5, 560);
    await expanded(false);
    checks.push('Desktop Features disclosure click, keyboard focus, Tab exit, Escape and outside dismissal');
  }

  for (const [width, height] of [[1280, 800], [390, 844], [320, 568]]) {
    await page.setViewportSize({ width, height });
    await goto('/#scanner');
    const scanner = page.getByRole('region', { name: 'Website scanner', exact: true });
    assert.equal(await page.locator('#scanner').count(), 1);
    await scanner.waitFor();
    const input = scanner.getByRole('textbox', { name: 'Website URL to scan' });
    const visible = () => scanner.evaluate(card => {
      const rect = card.getBoundingClientRect();
      return rect.top >= document.querySelector('.site-header').getBoundingClientRect().bottom && rect.bottom <= innerHeight;
    });
    await until(visible, 'scanner controls clear sticky header and viewport edge');
    await noOverflow();
    await screenshot('scanner-anchor-' + width);
    await scanner.focus();
    await page.keyboard.press('Tab');
    assert(await scanner.getByRole('tab', { name: 'Scan', exact: true }).evaluate(el => document.activeElement === el));
    for (let i = 0; i < 5 && !(await input.evaluate(el => el === document.activeElement)); i++) await page.keyboard.press('Tab');
    assert(await input.evaluate(el => {
      const ctx = document.createElement('canvas').getContext('2d');
      ctx.font = getComputedStyle(el).font;
      return el === document.activeElement && ctx.measureText(el.placeholder).width <= el.clientWidth &&
        getComputedStyle(el.parentElement).outlineStyle === 'solid';
    }), 'URL hint fits and keyboard focus is visible');
    await screenshot('scanner-focus-' + width);
    assert.deepEqual(await funnelEvents(), []);
    await goto(path + '?source=report');
  }
  checks.push('Scanner anchor, URL hint and keyboard focus at desktop, mobile and 320x568');

  // Navigation must work even when this credential-free build has no Supabase config.
  for (const width of [320, 390, 800, 1024]) {
    await page.setViewportSize({ width, height: 844 });
    const toggle = page.getByRole('button', { name: 'Open menu', exact: true });
    await toggle.focus();
    await page.keyboard.press('Enter');
    const nav = page.getByRole('navigation', { name: 'Mobile navigation' });
    await nav.waitFor();
    assert.equal(await page.getByRole('button', { name: 'Close menu', exact: true }).getAttribute('aria-expanded'), 'true');
    await nav.getByRole('button', { name: 'Features', exact: true }).click();
    assert.equal(await nav.getByRole('button', { name: 'Features', exact: true }).getAttribute('aria-expanded'), 'true');
    await nav.getByRole('link', { name: /Free tools/ }).scrollIntoViewIfNeeded();
    await noOverflow();
    assert(await nav.evaluate(el => el.getBoundingClientRect().bottom <= innerHeight), 'Menu fits the viewport');
    await screenshot(`mobile-menu-${width}`);
    await page.keyboard.press('Escape');
    assert.equal(await nav.isVisible(), false);
    assert(await toggle.evaluate(el => el === document.activeElement));
    await toggle.click();
    await nav.getByRole('link', { name: 'Implementation services', exact: true }).click();
    await page.waitForURL(origin + path);
    assert.equal(await page.getByRole('navigation', { name: 'Mobile navigation' }).isVisible(), false);
    await page.getByRole('button', { name: 'Open menu', exact: true }).click();
    await page.locator('.site-header').click({ position: { x: 190, y: 30 } });
    await until(async () => !(await page.getByRole('navigation', { name: 'Mobile navigation' }).isVisible()), 'outside click closes menu');
    await goto(path + '?source=report');
  }
  await page.setViewportSize({ width: 1280, height: 900 });
  assert.equal(await page.getByRole('button', { name: 'Open menu', exact: true }).isVisible(), false);
  assert.equal(await page.getByRole('navigation', { name: 'Primary navigation' }).getByRole('link', { name: 'Implementation services' }).getAttribute('href'), path);
  assert.equal(await page.locator('.services-price strong').allTextContents().then(prices => prices.join(',')), '$499,$1,499,$999');
  checks.push('Mobile menu without auth config, keyboard/Escape/link close, scrollable features, tablet breakpoints and service pricing');

  assert.doesNotMatch(await page.locator('main').innerText(), /\b(hours?|hourly)\b/i);
  assert.equal(await page.locator('.services-recommended').innerText(), 'Recommended starting point');
  assert.match(await page.locator('.services-package').nth(1).innerText(), /up to 3 existing priority pages/);
  assert.match(await page.locator('.services-package').nth(2).innerText(), /up to 2 existing-page improvements/);
  for (const width of [1280, 390]) {
    await page.setViewportSize({ width, height: 900 });
    await page.locator('#scope').scrollIntoViewIfNeeded();
    await noOverflow();
    await screenshot(`service-packages-${width}`, true);
  }
  const engagement = page.locator('#service-engagement');
  assert.equal(await engagement.inputValue(), 'unsure');
  const scopes = [['Fixes Sprint', 'fixes'], ['AEO/GEO Foundation', 'key-pages'], ['Ongoing Optimization', 'ongoing']];
  for (const width of [1280, 390, 320]) {
    await page.setViewportSize({ width, height: 900 });
    for (const [label, value] of scopes) {
      const link = page.getByRole('link', { name: 'Discuss ' + label, exact: true });
      assert.equal(await link.getAttribute('href'), '#enquiry');
      if (width === 1280) await link.press('Enter');
      else await link.click();
      await until(async () => await engagement.inputValue() === value, 'selected scope ' + value);
      await page.waitForURL(origin + path + '?source=report#enquiry');
      assert.deepEqual(await funnelEvents(), []);
      await noOverflow();
    }
    await page.locator('.services-packages').screenshot({ path: output + '/scope-cards-' + width + '.png', animations: 'disabled' });
    await page.locator('.services-form').screenshot({ path: output + '/scope-form-' + width + '.png', animations: 'disabled' });
  }
  await page.setViewportSize({ width: 390, height: 900 });
  await engagement.selectOption('unsure');
  assert.equal(await engagement.inputValue(), 'unsure');
  checks.push('Scope links select the editable package without form events or query changes at 1280, 390 and 320');


  const submit = page.locator('form button[type="submit"]');
  await submit.click();
  await page.locator('#contact-name-error').waitFor();
  await until(() => page.locator('#contact-name').evaluate(el => el === document.activeElement), 'name error focus');
  // Repeat the same validation result. Focus must work even when the error text is unchanged.
  await page.locator('#contact-email').focus();
  const retry = page.waitForResponse(response => response.url() === origin + '/api/contact');
  await submit.press('Enter');
  assert.equal((await retry).status(), 400);
  await until(() => page.locator('#contact-name').evaluate(el =>
    document.activeElement === el && !el.disabled && el.getAttribute('aria-invalid') === 'true'
    && !!document.getElementById('contact-name-error')?.textContent), 'enabled invalid name on retry');
  await page.locator('#contact-name').fill('Synthetic Fixture');
  await page.locator('#contact-name-error').waitFor({ state: 'detached' });
  assert(await page.locator('#contact-name').evaluate(el => document.activeElement === el), 'editing must not jump to the next error');
  await page.locator('#contact-email').fill('fixture@example.invalid');
  await page.locator('#service-website').fill('https://example.invalid/?private=not-a-real-token');
  await page.locator('#contact-message').fill('Synthetic local browser fixture for implementation enquiry.');
  await submit.click();
  await until(async () => (await page.locator('#service-website-error').innerText()).length > 0, 'website error');
  await until(() => page.locator('#service-website').evaluate(el => el === document.activeElement), 'website error focus');
  await page.setViewportSize({ width: 390, height: 844 });
  await noOverflow();
  await screenshot('services-mobile', true);
  await page.locator('#service-website').scrollIntoViewIfNeeded();
  await screenshot('form-mobile-error');
  assert.equal((await funnelEvents()).filter(item => item.event === 'service_form_start').length, 1);
  assert.equal((await funnelEvents()).filter(item => item.event === 'service_lead_saved').length, 0);
  checks.push('Real invalid API responses, field focus and mobile error layout');

  await page.getByRole('link', { name: 'Discuss AEO/GEO Foundation', exact: true }).click();
  await until(async () => await engagement.inputValue() === 'key-pages', 'change scope without clearing edits');
  assert.equal(await page.locator('#contact-name').inputValue(), 'Synthetic Fixture');
  assert.equal(await page.locator('#contact-message').inputValue(), 'Synthetic local browser fixture for implementation enquiry.');
  await page.locator('#service-website').fill('https://example.invalid');
  let payload;
  let succeed = false;
  let contactRequests = 0;
  await page.route('**/api/contact', async route => {
    contactRequests++;
    payload = route.request().postDataJSON();
    await pause(350);
    await route.fulfill({ status: succeed ? 200 : 503, contentType: 'application/json', body: JSON.stringify(succeed ? { success: true } : { error: 'Synthetic storage unavailable. Please retry.' }) });
  });
  await submit.click();
  await until(() => submit.isDisabled(), 'sending disabled state');
  await page.getByText('Synthetic storage unavailable. Please retry.', { exact: true }).waitFor();
  await until(() => submit.isEnabled(), 'retry enabled state');
  assert.equal((await funnelEvents()).filter(item => item.event === 'service_lead_saved').length, 0);
  succeed = true;
  await submit.click();
  await page.locator('.contact-success').waitFor();
  assert.match(await page.locator('.contact-success').innerText(), /has been saved/);
  assert.equal(payload.service.source, 'report');
  assert.equal(payload.service.engagement, 'key-pages');
  assert.deepEqual(Object.keys(payload.service).sort(), ['engagement', 'platform', 'source', 'website']);
  const savedEvents = (await funnelEvents()).filter(item => item.event === 'service_lead_saved');
  assert.deepEqual(savedEvents, [{ event: 'service_lead_saved', aeocheck_event_version: 1, aeocheck_source: 'report', aeocheck_engagement: 'key-pages' }]);
  assert.equal((await funnelEvents()).filter(item => item.event === 'service_form_start').length, 1);
  checks.push('Intercepted sending, failure/retry and confirmed-success UI; no valid lead sent; one privacy-safe saved event only after success');

  await goto('/contact?subject=services');
  await page.locator('#service-website').waitFor();
  assert.equal(await page.locator('#contact-subject').inputValue(), 'Optimization services');
  await noOverflow();
  await screenshot('contact-services-mobile', true);
  await goto('/contact');
  assert.equal(await page.locator('#contact-subject').inputValue(), 'General question');
  assert.equal(await page.locator('#service-website').count(), 0);
  await page.locator('#contact-name').focus();
  assert.deepEqual(await funnelEvents(), []);
  checks.push('Existing service and general contact subjects');
  for (const url of ['/blog/best-aeo-tools-ai-search-visibility', '/tools/schema-checker']) {
    await goto(url);
    const link = page.getByRole('link', { name: 'Explore implementation', exact: true });
    assert.equal(await link.count(), 1);
    assert.equal(await link.getAttribute('href'), path + '?source=content');
    await link.click();
    await page.waitForURL(origin + path + '?source=content');
    assert.deepEqual((await funnelEvents()).filter(item => item.event === 'service_cta_click'), [{ event: 'service_cta_click', aeocheck_event_version: 1, aeocheck_source: 'content', aeocheck_engagement: null }]);
  }
  checks.push('Comparison guide and tool service discovery');
  for (const width of [1280, 390]) {
    await page.setViewportSize({ width, height: 900 });
    await goto('/pricing');
    const software = await page.locator('script[type="application/ld+json"]').evaluateAll(nodes => nodes.map(node => JSON.parse(node.textContent)).find(value => value['@type'] === 'SoftwareApplication'));
    assert.equal(software.hasOfferCatalog, undefined);
    assert.deepEqual(software.offers.map(offer => [offer.name, offer.price, offer.priceCurrency]), [['Free', '0', 'USD'], ['Starter', '9', 'USD'], ['Pro', '19', 'USD'], ['Agency', '49', 'USD']]);
    assert.match(software.offers[3].description, /Unlimited monitored URLs/);
    assert.doesNotMatch(JSON.stringify(software), /-1 monitored/);
    assert.deepEqual(software.offers.filter(offer => offer.priceSpecification).map(offer => offer.name), ['Pro', 'Agency']);
    for (const price of ['$0', '$9', '$19', '$49']) assert.equal(await page.getByText(price, { exact: true }).count(), 1);
    await noOverflow();
    for (const [label, price] of [['starter', '$9'], ['agency', '$49']]) {
      await page.getByText(price, { exact: true }).scrollIntoViewIfNeeded();
      await screenshot(`software-pricing-${label}-${width}`);
    }
  }
  checks.push('Software pricing at both widths: preserved visible prices, direct offers/intervals, unlimited sentinel translated and canonical JSON-LD');

  for (const [url, source] of [['/', 'home'], ['/pricing', 'pricing']]) {
    await goto(url);
    const block = page.getByRole('complementary', { name: 'Implementation help' });
    assert.equal(await block.count(), 1);
    assert.equal(await block.locator('a').getAttribute('href'), path + '?source=' + source);
    for (const width of [1280, 390]) {
      await page.setViewportSize({ width, height: 900 });
      await noOverflow();
      await block.scrollIntoViewIfNeeded();
      await screenshot(`${source}-cta-${width}`);
    }
    await block.locator('a').click();
    await page.waitForURL(origin + path + '?source=' + source);
    assert.equal((await funnelEvents()).find(item => item.event === 'service_cta_click')?.aeocheck_source, source);
  }
  checks.push('One homepage/pricing CTA and responsive neighboring sections');

  const fixtureModule = { exports: {} };
  const compiled = ts.transpileModule(await readFile('lib/sample-report.ts', 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS } });
  vm.runInNewContext(compiled.outputText, { exports: fixtureModule.exports });
  const sample = fixtureModule.exports.SAMPLE_REPORT;
  for (const width of [1280, 390]) {
    await page.setViewportSize({ width, height: 900 });
    await goto('/blog/best-aeo-tools-ai-search-visibility');
    assert.equal(await page.locator('link[rel="canonical"]').getAttribute('href'), 'https://www.aeocheck.co/blog/best-aeo-tools-ai-search-visibility');
    const articleSchema = JSON.parse(await page.locator('script[type="application/ld+json"]').first().textContent());
    assert.match(JSON.stringify(articleSchema), /2026-05-21/);
    assert.match(JSON.stringify(articleSchema), /2026-11-24/);
    const postSchema = articleSchema['@graph'].find(node => node['@type'] === 'BlogPosting');
    assert.equal(postSchema.author['@type'], 'Organization');
    assert.equal(postSchema.author.name, 'AEOCheck');
    const workflow = page.getByRole('heading', { name: 'How do you check AI-generated articles for AEO readiness?', exact: true });
    await workflow.waitFor();
    assert.equal(await page.getByRole('link', { name: 'article readiness scan', exact: true }).getAttribute('href'), '/#scanner');
    assert.equal(await page.getByRole('link', { name: 'page-level sample findings', exact: true }).getAttribute('href'), '/sample-report');
    await noOverflow();
    await screenshot(`article-readiness-guide-${width}`, true);
  }
  await goto('/blog/best-aeo-tools-ai-search-visibility');
  assert.equal(await page.getByRole('link', { name: 'view a sample report', exact: true }).getAttribute('href'), '/sample-report');
  await page.getByRole('link', { name: 'Run the free AEO checker', exact: true }).click();
  await page.waitForURL(origin + '/');
  await page.getByRole('form', { name: 'Scan a website', exact: true }).waitFor();
  checks.push('Existing best-checker guide article-review workflow: original date, genuine update date, canonical, no overflow and scanner/sample-report journey at desktop/mobile');
  for (const width of [1280, 390, 320]) {
    await page.setViewportSize({ width, height: 900 });
    await goto('/blog/chatgpt-product-recommendations');
    assert.equal(await page.locator('h1').textContent(), 'How to Get Your Website into ChatGPT Product Recommendations');
    assert(await page.locator('h1').evaluate(el => {
      const range = document.createRange(); range.selectNodeContents(el);
      return [...range.getClientRects()].every(rect => rect.left >= 0 && rect.right <= innerWidth + 1);
    }), 'Every title line fits the viewport');
    assert.equal(await page.locator('link[rel="canonical"]').getAttribute('href'), 'https://www.aeocheck.co/blog/chatgpt-product-recommendations');
    const graph = JSON.parse(await page.locator('script[type="application/ld+json"]').first().textContent())['@graph'];
    const post = graph.find(node => node['@type'] === 'BlogPosting');
    assert.match(post.datePublished, /^2026-06-05/);
    assert.match(post.dateModified, /^2026-11-26/);
    assert.equal(post.author['@type'], 'Organization');
    const faq = graph.find(node => node['@type'] === 'FAQPage');
    const bodyText = await page.locator('article').textContent();
    for (const question of faq.mainEntity) {
      assert(bodyText.includes(question.name));
      assert(bodyText.includes(question.acceptedAnswer.text));
    }
    assert.equal(await page.locator('script[type="application/ld+json"]').count(), 1, 'Worked example stays inert');
    const example = await page.locator('pre code').textContent();
    assert(example.includes('LAMP-WHITE-800'));
    assert(example.includes('https://example.com/products/lamp-white#product'));
    await page.getByRole('heading', { name: 'What schema helps ChatGPT understand your products?', exact: true }).waitFor();
    assert.equal(await page.getByRole('link', { name: 'check your product-page markup', exact: true }).getAttribute('href'), '/tools/schema-checker');
    assert.equal(await page.getByRole('link', { name: 'Run a product-page readiness scan', exact: true }).getAttribute('href'), '/#scanner');
    assert.equal(await page.getByRole('link', { name: 'inspect a sample report', exact: true }).getAttribute('href'), '/sample-report');
    await noOverflow();
    if (width !== 320) await screenshot(`product-schema-guide-${width}`, true);
  }
  await page.getByRole('link', { name: 'check your product-page markup', exact: true }).click();
  await page.waitForURL(origin + '/tools/schema-checker');
  await page.getByRole('button', { name: 'Check schema', exact: true }).waitFor();
  await goto('/blog/chatgpt-product-recommendations');
  await page.getByRole('link', { name: 'Run a product-page readiness scan', exact: true }).click();
  await page.waitForURL(origin + '/#scanner');
  await page.getByRole('form', { name: 'Scan a website', exact: true }).waitFor();
  checks.push('Product recommendation guide: inert Product/Organization example, visible/structured FAQ agreement, original publication/updated date/canonical, source and schema/scanner/sample paths at desktop/mobile/320px; no inclusion promise');
  for (const width of [1280, 390, 320]) {
    await page.setViewportSize({ width, height: 900 });
    await goto('/blog/how-to-check-schema-markup');
    assert.equal(await page.locator('link[rel="canonical"]').getAttribute('href'), 'https://www.aeocheck.co/blog/how-to-check-schema-markup');
    const graph = JSON.parse(await page.locator('script[type="application/ld+json"]').first().textContent())['@graph'];
    const post = graph.find(node => node['@type'] === 'BlogPosting');
    assert.match(post.datePublished, /^2026-11-16/); assert.match(post.dateModified, /^2026-12-21/);
    assert.equal(post.author['@type'], 'Organization');
    const articleText = await page.locator('article').textContent();
    for (const q of graph.find(node => node['@type'] === 'FAQPage').mainEntity) { assert(articleText.includes(q.name)); assert(articleText.includes(q.acceptedAnswer.text)); }
    assert.equal(await page.locator('script[type="application/ld+json"]').count(), 1, 'Schema example stays inert');
    const examples = await page.locator('pre code').allTextContents();
    assert.equal(examples.length, 2);
    const [before, after] = examples.map(code => JSON.parse(code)['@graph']);
    assert.equal(before[0].name, 'Harbor Workshop');
    assert.equal(before[0].url, undefined);
    assert.deepEqual(after, [{ ...before[0], url: 'https://example.com/' }, before[1]]);
    assert(articleText.includes('block 1, /@graph/0')); assert(articleText.includes('May 7, 2026'));
    await page.getByRole('heading', { name: 'How do you turn a schema finding into a fix?', exact: true }).waitFor();
    assert.equal(await page.getByRole('link', { name: 'page JSON-LD checker', exact: true }).getAttribute('href'), '/tools/schema-checker');
    assert.equal(await page.getByRole('link', { name: 'run a free AEO readiness scan', exact: true }).getAttribute('href'), '/#scanner');
    assert.equal(await page.getByRole('link', { name: 'inspect a sample report', exact: true }).getAttribute('href'), '/sample-report');
    await noOverflow();
    if (width !== 320) await screenshot(`schema-repair-guide-${width}`, true);
  }
  await page.getByRole('link', { name: 'page JSON-LD checker', exact: true }).click();
  await page.waitForURL(origin + '/tools/schema-checker');
  await page.getByRole('button', { name: 'Check schema', exact: true }).waitFor();
  await goto('/blog/how-to-check-schema-markup');
  await page.getByRole('link', { name: 'run a free AEO readiness scan', exact: true }).click();
  await page.waitForURL(origin + '/#scanner');
  await page.getByRole('form', { name: 'Scan a website', exact: true }).waitFor();
  checks.push('Schema guide repair workflow: inert graph, coverage/source/FAQ deprecation guidance, original/revised dates and organization author, FAQ parity and checker/scanner paths at 1280/390/320');
  {
    const original = page.viewportSize();
    for (const status of ['pass', 'warn']) {
      const id = 'synthetic-faq-' + status;
      const fixture = {
        ...sample, reportId: id, url: 'https://example.invalid', aiInsights: null, unlocked: true, isFullReport: true,
        checks: sample.checks.map(c => c.id === 'faq_schema' ? { ...c, status, detail: 'Synthetic FAQ signal' } : c),
      };
      await page.addInitScript(({ id, fixture }) => sessionStorage.setItem('aeocheck_report:' + id, JSON.stringify(fixture)), { id, fixture });
      await goto('/report?id=' + id);
      await page.locator('.schema-analysis-grid').waitFor();
      const flagged = status === 'warn';
      assert.equal(await page.locator('.schema-tag-missing').filter({ hasText: 'FAQPage' }).count(), Number(flagged));
      assert.equal((await page.locator('.service-cta').innerText()).includes('Fixes Sprint'), flagged);
      assert.equal(await page.locator('.service-cta a').getAttribute('href'), path + '?source=report');
      if (!flagged) continue;
      const toggle = page.locator('.issue-accordion-toggle').filter({ hasText: 'FAQ Schema' });
      if (await toggle.getAttribute('aria-expanded') !== 'true') await toggle.press('Enter');
      const retest = page.locator('.issue-expanded a[href="/tools/faq-schema-validator"]');
      await retest.waitFor();
      for (const width of [1280, 390, 320]) {
        await page.setViewportSize({ width, height: 810 });
        await retest.evaluate(el => el.scrollIntoView({ block: 'center', behavior: 'instant' }));
        await noOverflow();
        await screenshot('faq-report-retest-' + width);
      }
    }
    await page.setViewportSize(original);
    checks.push('Report offers conditional FAQ review, static free retest and optional implementation');
  }
  {
    const id = 'synthetic-retest-outcomes';
    const checks = [
      { id: 'title', label: 'Page title', status: 'pass' },
      { id: 'meta_desc', label: 'Meta description', status: 'warn' },
      { id: 'robots', label: 'Robots policy', status: 'warn', diagnostic: { state: 'blocked' } },
      { id: 'h1', label: 'Main heading', status: 'fail' },
      { id: 'canonical', label: 'Canonical', status: 'pass' },
    ].map(check => ({ ...check, weight: 1, detail: 'Synthetic finding' }));
    const previous = { score: 41, scannedAt: '2026-12-10T12:00:00Z', methodologyVersion: 'fixture',
      checks: [...checks.slice(0, 4).map(({ id, label }, i) => ({ id, label, status: ['warn','fail','warn','pass'][i] })),
        { id: 'absent', label: 'Missing check', status: 'fail' }] };
    for (const key of ['alt_text', 'faq_schema', 'article_schema']) {
      const extra = { id: key, label: 'Additional ' + key, status: 'fail' };
      previous.checks.push(extra);
      checks.push({ ...extra, detail: 'Synthetic finding', weight: 1 });
    }
    const fixture = { ...sample, reportId: id, url: 'https://example.invalid', previous, methodology: { version: 'fixture', evidence: { pageSource: 'html' } }, checks, aiInsights: null, unlocked: true, isFullReport: true };
    await page.addInitScript(({ id, fixture }) => sessionStorage.setItem(`aeocheck_report:${id}`, JSON.stringify(fixture)), { id, fixture });
    const original = page.viewportSize();
    for (const width of [1280, 390, 320]) {
      await page.setViewportSize({ width, height: 900 });
      await goto('/report?id=' + id);
      const panel = page.getByRole('region', { name: 'Changes since your last scan' });
      await panel.waitFor();
      for (const [category, title, transition] of [
        ['Now passing', 'Page title', 'Warning → Pass'],
        ['Still flagged', 'Meta description', 'Fail → Warning'],
        ['Newly flagged', 'Main heading', 'Pass → Fail'],
      ]) {
        const card = panel.locator('.score-breakdown-card').filter({ hasText: category });
        assert.equal(await card.locator('li').count(), category === 'Still flagged' ? 4 : 1);
        assert((await card.innerText()).includes(title));
        assert((await card.innerText()).includes(transition));
      }
      const more = panel.locator('summary');
      const extra = panel.getByText('Additional article_schema', { exact: false });
      assert(await extra.isHidden());
      await more.press('Enter');
      assert(await extra.isVisible());
      await noOverflow();
      await more.press('Space');
      assert(await extra.isHidden());
      assert(await more.evaluate(el => el.matches(':focus-visible') &&
        getComputedStyle(el).outlineColor === 'rgb(0, 229, 160)' && getComputedStyle(el).outlineStyle !== 'none'));
      const text = await panel.innerText();
      assert.match(text, /Could not verify · Robots policy/);
      assert.match(text, /Absent from this scan · 1/);
      assert.match(text, /Only in this scan · 1/);
      await noOverflow();
      await panel.evaluate(el => el.scrollIntoView({ block: 'center', behavior: 'instant' }));
      await screenshot('retest-outcomes-' + width);
    }
    await page.setViewportSize(original);
    checks.push('Retest separates passing, partial, newly flagged, unavailable and unmatched results');
  }

  // Collapsing a tall preceding issue can carry the selected heading above the sticky header.
  const originalViewport = page.viewportSize();
  for (const width of [1280, 390, 320]) {
    await page.setViewportSize({ width, height: width === 320 ? 568 : 800 });
    await goto('/sample-report');
    const toggles = page.locator('.issue-accordion-toggle');
    const first = toggles.first();
    const second = toggles.nth(1);
    const center = control => control.evaluate(el => el.scrollIntoView({ block: 'center', behavior: 'instant' }));
    const verifyIssue = async control => {
      assert.equal(await control.getAttribute('aria-expanded'), 'true');
      assert.equal(await page.locator('.issue-expanded').count(), 1);
      const bounds = await control.evaluate(el => ({
        header: document.querySelector('.site-header').getBoundingClientRect().bottom,
        top: el.getBoundingClientRect().top,
        problem: el.nextElementSibling.querySelector('.issue-section-label').getBoundingClientRect().bottom,
        viewport: innerHeight,
      }));
      assert(bounds.top >= bounds.header && bounds.problem <= bounds.viewport, JSON.stringify(bounds));
      await noOverflow();
    };
    await center(first);
    const initial = (await first.boundingBox()).y;
    await first.press('Enter');
    await verifyIssue(first);
    assert(Math.abs((await first.boundingBox()).y - initial) < 2, 'Already visible issue moved');
    await center(second);
    await second.press('Space');
    await verifyIssue(second);
    assert.equal(await first.getAttribute('aria-expanded'), 'false');
    assert(await second.evaluate(el => el.matches(':focus-visible') && getComputedStyle(el).outlineStyle === 'solid'));
    await screenshot('issue-switch-' + width);
    await second.press('Enter');
    assert.equal(await page.locator('.issue-expanded').count(), 0);
    await center(first);
    await first.click();
    await center(second);
    await second.click();
    await verifyIssue(second);

    const actions = page.locator('.action-plan-item button');
    assert.equal(await actions.count(), await page.locator('.action-plan-item').count());
    const jump = actions.first();
    const title = (await jump.getAttribute('aria-label')).replace(/^View fix for /, '');
    const target = page.getByRole('button', { name: 'Collapse details for ' + title, exact: true });
    await center(jump);
    await screenshot('plan-fix-' + width);
    await jump.press('Enter');
    await verifyIssue(target);
    assert(await target.evaluate(el => el.matches(':focus-visible')));
    await page.locator('.issue-expanded').getByText('Recommended fix', { exact: true }).waitFor();
    await center(jump);
    await jump.click();
    await verifyIssue(target);
    assert(await target.evaluate(el => document.activeElement === el));
  }
  await page.setViewportSize(originalViewport);
  checks.push('Report issue switching keeps the active heading and problem visible with keyboard and pointer');
  let scanSucceeds = false;
  await page.route('**/api/scan', async route => {
    const result = { ...sample, reportId: 'funnel-synthetic', url: 'https://example.invalid/private?token=secret', isFullReport: false, unlocked: false };
    const stream = [{ type: 'progress', step: 6, label: 'Complete', status: 'complete' }, { type: 'result', result }].map(event => 'data: ' + JSON.stringify(event) + '\n\n').join('');
    await route.fulfill(scanSucceeds ? { status: 200, contentType: 'text/event-stream', body: stream } : { status: 400, contentType: 'application/json', body: JSON.stringify({ error: 'Synthetic failed scan' }) });
  });
  for (const success of [false, true]) {
    scanSucceeds = success;
    await goto('/');
    const form = page.getByRole('form', { name: 'Scan a website', exact: true });
    await form.locator('input').fill('https://example.invalid/private?token=secret');
    await form.getByRole('button', { name: 'Scan My Website', exact: true }).click();
    if (success) await page.waitForURL(origin + '/report?id=funnel-synthetic');
    else await page.getByText('Synthetic failed scan', { exact: true }).waitFor();
    const events = await funnelEvents();
    assert.deepEqual(events.map(item => item.event), success ? ['scan_start', 'scan_complete'] : ['scan_start']);
    for (const event of events) assert.deepEqual(Object.keys(event).sort(), ['aeocheck_engagement', 'aeocheck_event_version', 'aeocheck_source', 'event']);
    assert.doesNotMatch(JSON.stringify(events), /example\.invalid|secret|funnel-synthetic/);
  }
  checks.push('Synthetic scanner dispatch/completion signals, no completion on failure, and no scanned URL/report token in event payloads');

  for (const full of [true, false]) {
    const id = full ? 'synthetic-full' : 'synthetic-preview';
    const fixture = { ...sample, reportId: id, url: 'https://example.invalid', unlocked: full, isFullReport: full, redacted: !full };
    if (!full) fixture.aiInsights = { ...fixture.aiInsights, recommendations: [], quickWin: '', contentGap: '' };
    await page.addInitScript(({ id, fixture }) => sessionStorage.setItem(`aeocheck_report:${id}`, JSON.stringify(fixture)), { id, fixture });
    for (const width of [1280, 390, 320]) {
      await page.setViewportSize({ width, height: width === 390 ? 844 : 900 });
      await goto('/report?id=' + id);
      const block = page.getByRole('complementary', { name: 'Implementation help' });
      await block.waitFor();
      const requestsBefore = contactRequests;
      assert.equal(await block.count(), 1);
      assert.equal(await block.locator('a').getAttribute('href'), path + '?source=report');
      assert.equal(await page.getByText(full ? 'Full Report' : 'Free Preview', { exact: true }).count(), 1);
      await noOverflow();
      const visibleTitles = await page.locator('.issue-toggle-title').allTextContents();
      if (!full) assert(visibleTitles.length <= 3);
      for (const action of await page.locator('.action-plan-item button').all()) {
        assert(visibleTitles.includes((await action.getAttribute('aria-label')).replace(/^View fix for /, '')));
      }
      await block.scrollIntoViewIfNeeded();
      await screenshot(`report-${full ? 'full' : 'preview'}-${width}`);
      const topics = block.getByRole('checkbox');
      const summary = block.locator('summary');
      await summary.press('Enter');
      assert.equal(await block.getByRole('checkbox', { checked: true }).count(), 0);
      assert.equal(await block.getByRole('checkbox', { name: 'FAQ markup' }).count(), Number(full));
      await topics.first().press('Space');
      await block.getByRole('button', { name: 'Clear selection' }).press('Enter');
      assert.equal(await block.locator('a').getAttribute('href'), path + '?source=report');
      assert(await topics.first().evaluate(el => document.activeElement === el));
      const meta = block.getByRole('checkbox', { name: 'Meta description' });
      await meta.press('Space');
      const review = block.getByRole('link', { name: 'Review request' });
      const draft = await block.getByText(/^Please review these areas/).textContent();
      assert.match(draft, /Meta description/);
      assert.doesNotMatch(draft, /example\.invalid|synthetic-|FAQ markup|No meta description found/);
      assert.equal(await review.getAttribute('href'), path + '?source=report#enquiry');
      await review.evaluate(el => el.scrollIntoView({ block: 'center', behavior: 'instant' }));
      await noOverflow();
      await screenshot('proposal-preview-' + full + '-' + width);
      await review.press('Enter');
      await page.waitForURL(origin + path + '?source=report#enquiry');
      const message = page.locator('#contact-message');
      await until(async () => await message.inputValue() === draft, 'only selected topics reach editable request');
      assert.equal(await page.locator('#service-website').inputValue(), '');
      assert.equal(await page.locator('#contact-email').inputValue(), '');
      assert.equal(await page.locator('#service-engagement').inputValue(), 'unsure');
      assert.equal(await page.evaluate(() => JSON.stringify([localStorage, sessionStorage, window.dataLayer]).includes('Please review these areas')), false);
      await message.fill('Changed locally before submission.');
      assert.equal(await message.inputValue(), 'Changed locally before submission.');
      assert.equal(contactRequests, requestsBefore);
      await page.reload({ waitUntil: 'networkidle' });
      assert.equal(await message.inputValue(), '');
    }
  }
  checks.push('Synthetic full/preview reports at both widths; one CTA, no private report context');

  {
    const id = 'synthetic-resource-evidence';
    const checks = [
      { id: 'robots', label: 'Robots policy', status: 'warn', detail: 'robots.txt could not be verified: scanner request restricted (HTTP 403); absence is not established', weight: 2, diagnostic: { state: 'blocked', httpStatus: 403 } },
      { id: 'sitemap', label: 'Sitemap response', status: 'warn', detail: 'sitemap.xml could not be verified: HTTP 503; absence is not established', weight: 2, diagnostic: { state: 'http_error', httpStatus: 503 } },
      { id: 'llms_txt', label: 'Optional llms summary', status: 'warn', detail: 'llms.txt not found (HTTP 404)', weight: 2, diagnostic: { state: 'not_found', httpStatus: 404 } },
    ];
    const fixture = { ...sample, reportId: id, url: 'https://example.invalid', checks, aiInsights: null, unlocked: true, isFullReport: true };
    await page.addInitScript(({ id, fixture }) => sessionStorage.setItem(`aeocheck_report:${id}`, JSON.stringify(fixture)), { id, fixture });
    for (const width of [1280, 390]) {
      await page.setViewportSize({ width, height: width === 390 ? 844 : 900 });
      await goto('/report?id=' + id);
      for (const title of ['Robots policy', 'Sitemap response', 'Optional llms summary']) {
        const card = page.locator('.issue-accordion-card').filter({ has: page.locator('.issue-toggle-title', { hasText: title }) });
        await card.getByRole('button', { name: 'Expand details for ' + title, exact: true }).click();
        const text = await card.locator('.issue-expanded').innerText();
        assert.match(text, title === 'Optional llms summary' ? /optional \/llms\.txt summary/ : /retry before creating or replacing a file/);
        if (title !== 'Optional llms summary') assert.match(text, /absence is not established/);
        else assert.match(text, /does not guarantee AI inclusion/);
        await noOverflow();
        await card.scrollIntoViewIfNeeded();
        if (title !== 'Sitemap response') await screenshot(`resource-${title === 'Robots policy' ? 'restricted' : 'missing'}-${width}`);
      }
      const pack = page.getByRole('region', { name: 'Fix pack', exact: true });
      assert.equal(await pack.getByRole('heading', { name: 'robots.txt that welcomes AI crawlers', exact: true }).count(), 0);
      await pack.getByRole('heading', { name: 'llms.txt starter', exact: true }).waitFor();
    }
  }
  checks.push('Resource evidence at desktop/mobile: restricted/error verification-first guidance, optional confirmed-missing summary, no replacement robots starter');

  for (const state of ['generated', 'legacy', 'local']) {
    const id = `source-${state}`;
    const insights = state === 'local' ? null : { ...sample.aiInsights };
    if (state === 'generated') insights.provenance = {
      kind: 'provider_generated', provider: 'OpenRouter', requestedModel: 'openrouter/free',
      responseModel: 'vendor/model-v2', generatedAt: '2026-10-25T10:15:00.000Z',
    };
    const fixture = { ...sample, reportId: id, url: 'https://example.invalid', aiInsights: insights, unlocked: true, isFullReport: true };
    await page.addInitScript(({ id, fixture }) => sessionStorage.setItem(`aeocheck_report:${id}`, JSON.stringify(fixture)), { id, fixture });
    for (const width of [1280, 390]) {
      await page.setViewportSize({ width, height: width === 390 ? 844 : 900 });
      await goto('/report?id=' + id);
      const note = page.locator('.report-stack .recommendation-source');
      await note.waitFor();
      const text = await note.innerText();
      assert.match(text, state === 'generated' ? /AI-generated guidance with rule-based checks/ : state === 'legacy' ? /Analysis source unavailable/ : /Local rule-based guidance/);
      if (state === 'generated') {
        assert.match(text, /2026-10-25 10:15:00 UTC/);
        assert.match(text, /Requested model: openrouter\/free/);
        assert.match(text, /Provider-reported model: vendor\/model-v2/);
      } else assert.equal(await note.locator('time').count(), 0);
      await noOverflow();
      await note.evaluate(el => window.scrollTo(0, el.getBoundingClientRect().top + window.scrollY - 100));
      assert(await note.evaluate(el => el.getBoundingClientRect().top >= 90), 'Source note clears sticky header');
      await screenshot(`recommendation-${state}-${width}`);
      if (state === 'generated' && width === 1280) {
        // Guest reports intentionally do not mount paid PrintLayout. Review its synthetic
        // SSR fixture with the same loaded styles, without modifying application access.
        assert.equal(await page.locator('.print-layout').count(), 0);
        const styles = await page.locator('link[rel="stylesheet"]').evaluateAll(links => links.map(link => link.outerHTML).join(''));
        const printHtml = await readFile(`${output}/print-source-fixture.html`, 'utf8');
        await page.setContent(`<html><head>${styles}</head><body>${printHtml}</body></html>`, { waitUntil: 'networkidle' });
        await page.emulateMedia({ media: 'print' });
        const printed = page.locator('.print-layout .recommendation-source');
        assert.equal(await printed.isVisible(), true);
        assert.equal(await printed.innerText(), text);
        await printed.scrollIntoViewIfNeeded();
        await screenshot('recommendation-print');
        const retestHtml = await readFile(`${output}/print-retest.html`, 'utf8');
        await page.setContent(`<html><head>${styles}</head><body>${retestHtml}</body></html>`, { waitUntil: 'networkidle' });
        const heading = page.getByRole('heading', { name: 'Retest summary' });
        await heading.waitFor();
        const rows = page.locator('.pl-table').first().locator('tbody tr');
        assert.deepEqual(await rows.evaluateAll(list => list.map(row => Array.from(row.cells, cell => cell.textContent))), [
          ['Now passing', 'Title', 'Fail', 'Pass'],
          ['Still flagged', 'Description', 'Fail', 'Warning'],
          ['Newly flagged', 'Heading', 'Pass', 'Fail'],
        ]);
        await heading.evaluate(el => el.scrollIntoView({ block: 'start', behavior: 'instant' }));
        await screenshot('retest-print');
        assert((await page.pdf({ format: 'A4' })).length > 0);
        await page.emulateMedia({ media: 'screen' });
      }
    }
  }
  checks.push('Generated, unknown legacy and local recommendation disclosures at both widths; matching printable provenance');

  // Actual tracker markup with synthetic hook data only; no admin login or provider request.
  await goto('/ai-visibility');
  const trackerStyles = await page.locator('link[rel="stylesheet"]').evaluateAll(links => links.map(link => link.outerHTML).join(''));
  const trackerHtml = await readFile(`${output}/visibility-destination-fixture.html`, 'utf8');
  for (const width of [1280, 390]) {
    await page.setViewportSize({ width, height: width === 390 ? 844 : 900 });
    await page.setContent(`<html><head>${trackerStyles}</head><body><main><section class="launch-section llms-tool-section"><div class="launch-container">${trackerHtml}</div></section></main></body></html>`, { waitUntil: 'networkidle' });
    for (const summary of await page.locator('summary').all()) await summary.click();
    assert.match(await page.locator('body').innerText(), /wrapper.example: reached aeocheck.co/);
    assert.match(await page.locator('body').innerText(), /source destination not verified/);
    assert.match(await page.locator('body').innerText(), /older or unverified citation method/);
    await noOverflow();
    await page.locator('.llms-tool-result').scrollIntoViewIfNeeded();
    await screenshot(`visibility-destinations-${width}`);
    await page.locator('.vis-history').scrollIntoViewIfNeeded();
    await screenshot(`visibility-history-${width}`);
  }
  checks.push('Synthetic actual tracker markup at both widths: checked destinations, unavailable sources and older-method history labels; no provider/admin acceptance claimed');

  // Actual crawler-tool UI, isolated API responses; no external site crawl or quota mutation.
  for (const width of [1280, 390, 320]) {
    await page.setViewportSize({ width, height: 900 });
    await goto('/tools/ai-crawler-checker');
    await page.getByRole('heading', { name: 'Example: allow search, restrict training', exact: true }).waitFor();
    assert.equal(await page.locator('link[rel="canonical"]').getAttribute('href'), 'https://www.aeocheck.co/tools/ai-crawler-checker');
    assert.equal(await page.locator('h1').textContent(), 'AI Crawler Checker');
    const policy = await page.locator('pre[aria-label="Illustrative search and training robots policy"]').textContent();
    assert(policy.includes('User-agent: OAI-SearchBot'));
    assert(policy.includes('User-agent: GPTBot'));
    assert.equal(await page.getByRole('list', { name: 'Expected example policy findings', exact: true }).locator('li').count(), 4);
    const schemas = JSON.parse(await page.locator('script[type="application/ld+json"]').first().textContent());
    for (const q of schemas.find(node => node['@type'] === 'FAQPage').mainEntity) {
      await page.getByRole('heading', { name: q.name, exact: true }).waitFor();
      assert.equal(await page.getByText(q.acceptedAnswer.text, { exact: true }).count(), 1);
    }
    assert.equal(await page.getByRole('link', { name: 'OpenAI crawler reference', exact: true }).getAttribute('href'), 'https://developers.openai.com/api/docs/bots');
    assert.equal(await page.getByRole('link', { name: 'page readiness scan', exact: true }).getAttribute('href'), '/#scanner');
    assert.equal(await page.getByRole('link', { name: 'inspect sample readiness findings', exact: true }).getAttribute('href'), '/sample-report');
    await noOverflow();
    if (width !== 320) await screenshot(`crawler-repair-guide-${width}`, true);
  }
  await page.getByRole('link', { name: 'page readiness scan', exact: true }).click();
  await page.waitForURL(origin + '/#scanner');
  await page.getByRole('form', { name: 'Scan a website', exact: true }).waitFor();
  checks.push('Crawler repair guide: inert policy and four public/private expectations, visible/structured FAQ parity, source/canonical and scanner/sample journey at 1280/390/320, no overflow or production tool submission');
  let crawlerOutcome = 'training';
  const crawlerUrl = 'https://example.invalid/private?mode=secret';
  await page.route('**/api/tools/ai-crawler-check', async route => {
    assert.equal(route.request().method(), 'POST');
    assert.equal(route.request().postDataJSON().url, crawlerUrl);
    if (crawlerOutcome === 'error') return route.fulfill({ status: 502, contentType: 'application/json', body: JSON.stringify({ error: 'The robots.txt response was not a verified text policy. No crawler access verdict is available; check the response and retry.' }) });
    const crawlers = [
      { token: 'oai-searchbot', label: 'OAI-SearchBot (ChatGPT search)', kind: 'search', allowed: crawlerOutcome !== 'search', source: crawlerOutcome === 'missing' ? 'default' : 'wildcard' },
      { token: 'gptbot', label: 'GPTBot (OpenAI)', kind: 'training', allowed: crawlerOutcome === 'missing' || crawlerOutcome === 'user', source: crawlerOutcome === 'missing' ? 'default' : 'own' },
      { token: 'chatgpt-user', label: 'ChatGPT-User', kind: 'user', allowed: crawlerOutcome !== 'user', source: crawlerOutcome === 'user' ? 'own' : 'default' },
    ];
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ origin: 'https://example.invalid', checkedUrl: crawlerUrl, requestedRobotsUrl: 'https://example.invalid/robots.txt', robotsUrl: 'https://cdn.example.invalid/policy', found: crawlerOutcome !== 'missing', crawlers }) });
  });
  for (const width of [1280, 390]) {
    await page.setViewportSize({ width, height: 900 });
    await goto('/tools/ai-crawler-checker');
    const faq = JSON.parse(await page.locator('script[type="application/ld+json"]').first().textContent());
    assert.match(JSON.stringify(faq), /Allowing it does not prove/);
    await page.getByRole('textbox', { name: 'Website URL' }).fill(crawlerUrl);
    for (const outcome of ['training', 'search', 'user', 'missing', 'error']) {
      crawlerOutcome = outcome;
      await page.getByRole('button', { name: 'Check AI crawlers', exact: true }).click();
      if (outcome === 'error') {
        // Next's route announcer can also have role=alert. Keep a second visible alert
        // present so this regression cannot pass merely because navigation was fast.
        await page.evaluate(() => {
          const announcement = document.createElement('div');
          announcement.id = 'synthetic-navigation-alert';
          announcement.setAttribute('role', 'alert');
          announcement.textContent = 'Navigation announcement test fixture';
          document.body.append(announcement);
        });
        const toolError = page.getByRole('alert').filter({ hasText: 'No crawler access verdict is available' });
        await toolError.waitFor();
        assert.ok(await page.getByRole('alert').count() >= 2, 'exercise multiple alert roles');
        assert.equal(await toolError.innerText(), 'The robots.txt response was not a verified text policy. No crawler access verdict is available; check the response and retry.');
        await page.locator('#synthetic-navigation-alert').evaluate(element => element.remove());
        assert.equal(await page.locator('.llms-tool-result').count(), 0);
      } else {
        await page.locator('.crawler-verdict').waitFor();
        const expected = outcome === 'training' ? 'Search rules allow; other controls restrict' : outcome === 'search' ? 'Search crawling disallowed by robots.txt' : outcome === 'user' ? 'User-triggered rules restrict this page' : 'No robots policy found (HTTP 404)';
        await until(async () => (await page.locator('.crawler-verdict strong').innerText()) === expected, 'crawler verdict');
        assert.match(await page.locator('.crawler-verdict').innerText(), /not fetched/);
        assert.match(await page.locator('.crawler-verdict').innerText(), /private\?mode=secret/);
        assert.doesNotMatch(await page.locator('.llms-tool-result').innerText(), /Visible in AI search|cannot appear|keeps your content out/);
        assert.equal(await page.getByRole('heading', { name: 'Training and reuse controls', exact: true }).count(), 1);
      }
      await noOverflow();
      await screenshot(`crawler-${outcome}-${width}`, true);
    }
  }
  await page.unroute('**/api/tools/ai-crawler-check');
  checks.push('Crawler tool desktop/mobile: submitted page scope, search versus training/reuse rule labels, HTTP404 defaults and unavailable retry without stale verdict; FAQ/schema agree; no actual crawl or inclusion claim');

  // Next can preload scripts and styles for footer destinations as review grows.
  // Only exact same-build assets with the corresponding browser type qualify.
  const chunks = new Map();
  for (const name of await readdir('.next/static/chunks')) {
    if (/^[\w.-]+\.(js|css)$/.test(name)) {
      chunks.set('/_next/static/chunks/' + name, name.endsWith('.js') ? 'script' : 'stylesheet');
    }
  }

  // Existing generators hand off a local snapshot; form changes cannot overwrite edits.
  for (const width of [1280, 390, 320]) {
    await page.setViewportSize({ width, height: 900 });
    for (const kind of ['organization', 'article', 'faq']) {
      await goto(`/tools/${kind}-schema-generator`);
      const review = page.locator('.schema-generator-review');
      const open = review.getByRole('button', { name: 'Check and edit generated JSON-LD', exact: true });
      assert(await open.isDisabled());
      if (kind === 'organization') {
        await page.getByRole('textbox', { name: 'Organization name', exact: true }).fill('Local review marker');
        await page.getByRole('textbox', { name: 'Website URL', exact: true }).fill('https://example.com');
      } else if (kind === 'article') {
        await page.getByRole('textbox', { name: 'Headline', exact: true }).fill('Local review marker');
        await page.getByRole('textbox', { name: 'Article URL', exact: true }).fill('https://example.com/article');
        await page.getByRole('textbox', { name: 'Date published', exact: true }).fill('2026-12-02');
        assert.equal(await page.getByRole('textbox', { name: 'Date published', exact: true }).inputValue(), '2026-12-02', 'focus must not insert a fabricated or duplicated publication date');
        await page.getByRole('textbox', { name: 'Author name', exact: true }).fill('Example author');
        const published = page.getByRole('textbox', { name: 'Date published', exact: true });
        const modified = page.getByRole('textbox', { name: 'Date modified', exact: true });
        const articleOutput = page.getByRole('textbox', { name: 'Article JSON-LD', exact: true });
        const download = page.getByRole('button', { name: 'Download', exact: true });
        for (const invalid of ['2026-02-30', '1900-02-29', '2026-04-31', '2026-12-02T24:00:00Z']) {
          await published.fill(invalid);
          await until(async () => await open.isDisabled() && await download.isDisabled() && (await articleOutput.inputValue()) === '', 'invalid publication blocks output and review');
          assert.match(await page.locator('.faq-tool-warnings').innerText(), /real publish date/);
          assert.equal(await published.inputValue(), invalid, 'invalid input remains available for correction');
        }
        await noOverflow();
        await screenshot(`article-calendar-invalid-${width}`, true);
        const exactPublished = '2024-02-29T23:30:45.123-02:00';
        const exactModified = '2024-03-01T03:30:45.123+02:00';
        await published.fill(exactPublished);
        await modified.fill('2024-02-30T03:30:45.123+02:00');
        await until(async () => await download.isDisabled() && (await articleOutput.inputValue()) === '', 'invalid modification blocks export');
        assert.match(await page.locator('.faq-tool-warnings').innerText(), /real modified date/);
        await modified.fill('2024-03-01T03:29:45.123+02:00');
        await until(async () => (await page.locator('.faq-tool-warnings').innerText()).includes('earlier'), 'timezone-aware ordering');
        await modified.fill(exactModified);
        await until(async () => await download.isEnabled() && await open.isEnabled(), 'correct dates restore export and review');
        const exactOutput = await articleOutput.inputValue();
        const exactJson = JSON.parse(exactOutput.replace(/^<script[^>]*>\s*/, '').replace(/\s*<\/script>$/, ''));
        assert.equal(exactJson.datePublished, exactPublished);
        assert.equal(exactJson.dateModified, exactModified);
        const downloaded = page.waitForEvent('download');
        await download.click();
        const file = await downloaded;
        assert.equal(file.suggestedFilename(), 'article-schema.html');
        assert.equal(await readFile(await file.path(), 'utf8'), exactOutput);
        await noOverflow();
        await screenshot(`article-calendar-repaired-${width}`, true);

      } else {
        await page.getByRole('textbox', { name: 'Question 1', exact: true }).fill('How do I review a draft?');
        await page.getByRole('textbox', { name: 'Answer 1', exact: true }).fill('Use this local review marker example, edit it, then test the published URL.');
      }
      const generatedOutput = page.getByRole('textbox', { name: kind === 'organization' ? 'Organization JSON-LD' : kind === 'article' ? 'Article JSON-LD' : 'FAQPage JSON-LD', exact: true });
      await until(async () => await open.isEnabled() && Boolean(await generatedOutput.inputValue()), "generator output ready");
      const original = await generatedOutput.inputValue();
      const expected = JSON.parse(original.replace(/^<script[^>]*>\s*/, '').replace(/\s*<\/script>$/, ''));
      const publicLinks = new Set(await page.locator('a[href^="/"]').evaluateAll(links => links.map(link => new URL(link.href).pathname)));
      const requests = [];
      const record = request => requests.push({ resource: request.resourceType(), url: request.url(), method: request.method(), body: request.postData(), headers: request.headers() });
      page.on('request', record);
      await open.click();
      const editor = review.getByRole('textbox', { name: 'JSON-LD code', exact: true });
      await editor.waitFor();
      assert.deepEqual(JSON.parse(await editor.inputValue()), expected);
      assert.equal(await review.getByRole('textbox', { name: 'Page URL', exact: true }).count(), 0);
      const check = review.getByRole('button', { name: 'Check pasted JSON-LD', exact: true });
      await check.click();
      await until(async () => await review.locator('.crawler-verdict strong').count() === 1, 'generated snapshot checked');
      assert.equal(await generatedOutput.inputValue(), original);
      assert.equal(await review.getByRole("link", { name: "Run a free AEO scan", exact: true }).count(), 0);
      assert.equal(await page.locator(".faq-tool > .llms-tool-result > .llms-tool-cta").getByRole("link", { name: "Run a free AEO scan", exact: true }).count(), 1);
      const edited = JSON.parse(await editor.inputValue());
      if (kind === 'organization') delete edited['@graph'][0].name;
      else if (kind === 'article') delete edited.headline;
      else delete edited.mainEntity;
      const editedText = JSON.stringify(edited, null, 2);
      await editor.fill(editedText);
      await check.click();
      await until(async () => (await review.locator('.extract-list').innerText()).includes(kind === 'faq' ? 'Missing required' : 'Missing checked fields'), 'edited finding');
      // Changing generator fields keeps the open snapshot and its user edits.
      await page.getByRole('textbox', { name: kind === 'organization' ? 'Organization name' : kind === 'article' ? 'Headline' : 'Question 1', exact: true }).fill('Changed generator marker');
      await review.getByRole('status').waitFor();
      assert.equal(await editor.inputValue(), editedText);
      assert.notEqual(await generatedOutput.inputValue(), original);
      await noOverflow();
      await screenshot(`generator-review-${kind}-${width}`, true);
      await writeFile(`${output}/generator-review-${kind}-${width}-layout.json`, JSON.stringify({ review: await review.boundingBox(), editor: await editor.boundingBox(), verdict: await review.locator(".crawler-verdict").boundingBox() }));
      assert.equal(await page.evaluate(() => JSON.stringify({ ...localStorage, ...sessionStorage })).then(x => /Local review marker|Changed generator marker/.test(x)), false);
      page.off('request', record);
      const wire = decodeURIComponent(JSON.stringify(requests));
      assert(!/Local review marker|Changed generator marker/.test(wire), 'no snippet data in URLs, headers or bodies');
      for (const request of requests) {
        const url = new URL(request.url);
        assert.equal(request.method, 'GET');
        assert.equal(request.body, null);
        assert.equal(url.origin, origin);
        if (chunks.has(url.pathname)) {
          assert(request.url === origin + url.pathname, 'exact built asset without query or fragment');
          assert.equal(request.resource, chunks.get(url.pathname), 'only script and stylesheet loads');
          continue;
        }
        assert(publicLinks.has(url.pathname) && !url.pathname.startsWith('/api/'), 'prefetch stays on an existing public navigation destination');
        assert.equal(request.headers.rsc, '1');
        assert([...url.searchParams.keys()].every(key => key === '_rsc'), 'only static Next navigation prefetch permitted');
      }
      await review.getByRole('button', { name: 'Close review and discard edits', exact: true }).click();
      await editor.waitFor({ state: 'detached' });
      await open.click();
      await editor.waitFor();
      const latest = JSON.parse((await generatedOutput.inputValue()).replace(/^<script[^>]*>\s*/, '').replace(/\s*<\/script>$/, ''));
      assert.deepEqual(JSON.parse(await editor.inputValue()), latest);
      assert.equal(await review.getByRole('status').count(), 0);
    }
  }
  checks.push('Article generator dates at 1280/390/320: impossible calendar/24-hour inputs block output, download and review; errors preserve editable input; valid leap/timezone/fraction dates export exactly, chronological ordering retained');
  checks.push('FAQ/Article/Organization generator review at 1280/390/320: exact local JSON snapshot, manual check/edit, unchanged HTML export, changed-generator warning without lost edits, explicit close/reopen, no validation requests or snippet payloads/private storage');

  // Pasted code stays local; synthetic marker must never reach requests or storage.
  for (const width of [1280, 390, 320]) {
    await page.setViewportSize({ width, height: 900 });
    await goto('/tools/schema-checker');
    await page.getByRole('button', { name: 'Paste JSON-LD', exact: true }).click();
    const requests = [];
    const record = request => requests.push(request.url());
    page.on('request', record);
    const code = page.getByRole('textbox', { name: 'JSON-LD code', exact: true });
    await page.getByRole('button', { name: 'Load example', exact: true }).click();
    await page.getByRole('button', { name: 'Check pasted JSON-LD', exact: true }).click();
    assert.match(await page.locator('.llms-tool-result').innerText(), /Missing checked fields: url/);
    assert.equal(await page.getByLabel('Schema repair options').count(), 0);
    assert.match(await page.locator('.schema-paste-source').innerText(), /one input block/);
    assert.match(await page.locator('.extract-list').innerText(), /properties were not assessed/);
    const example = JSON.parse(await code.inputValue());
    example['@graph'][0].url = 'https://example.com/local-private-marker';
    const repaired = JSON.stringify(example, null, 2);
    await code.fill(repaired);
    assert.equal(await page.locator('.llms-tool-result').count(), 0, 'edits clear stale findings');
    await page.getByRole('button', { name: 'Check pasted JSON-LD', exact: true }).click();
    assert.equal(await page.getByText('Missing checked fields: url', { exact: true }).count(), 0);
    await page.getByRole('button', { name: 'Paste JSON-LD', exact: true }).click();
    assert.equal(await code.inputValue(), repaired, 'active mode click preserves unpublished work');
    assert.equal(await page.locator('.llms-tool-result').count(), 1, 'active mode click preserves findings');
    const downloadReady = page.waitForEvent('download');
    await page.getByRole('button', { name: 'Download JSON', exact: true }).click();
    const download = await downloadReady;
    assert.equal(download.suggestedFilename(), 'schema.json');
    assert.equal(await readFile(await download.path(), 'utf8'), repaired);
    await noOverflow();
    await screenshot(`schema-paste-repaired-${width}`, true);
    await code.fill('{"@type":');
    await page.getByRole('button', { name: 'Check pasted JSON-LD', exact: true }).click();
    assert.match(await page.locator('.crawler-verdict strong').innerText(), /syntax errors/);
    await code.fill('<img src="https://example.invalid/local-private-marker">');
    await page.getByRole('button', { name: 'Check pasted JSON-LD', exact: true }).click();
    await page.getByRole('alert').filter({ hasText: 'Paste JSON only' }).waitFor();
    assert.equal(await page.locator('.llms-tool-result').count(), 0);
    assert.equal(await page.locator('.schema-paste-form img').count(), 0);
    await page.getByRole('button', { name: 'Clear code', exact: true }).click();
    assert.equal(await code.inputValue(), '');
    // Next's route announcer is also an alert; assert this tool's error clears.
    await until(async () => await page.locator('.llms-tool-error').count() === 0, 'clear pasted-code error');
    assert.equal(await page.evaluate(() => JSON.stringify({ ...localStorage, ...sessionStorage })).then(x => x.includes('local-private-marker')), false);
    page.off('request', record);
    assert.deepEqual(requests, [], 'editing, checking, exporting and clearing pasted code make no requests');
    await page.getByRole('button', { name: 'Page URL', exact: true }).click();
    await page.getByRole('textbox', { name: 'Page URL', exact: true }).waitFor();
    await page.getByRole('button', { name: 'Paste JSON-LD', exact: true }).click();
    assert.equal(await code.inputValue(), '');
    await goto('/tools/faq-schema-validator');
    await page.getByRole('button', { name: 'Paste JSON-LD', exact: true }).click();
    await page.getByRole('button', { name: 'Load example', exact: true }).click();
    await page.getByRole('button', { name: 'Check pasted JSON-LD', exact: true }).click();
    assert.match(await page.locator('.crawler-verdict strong').innerText(), /1 FAQPage declaration/);
    await noOverflow();
    await page.setViewportSize({ width, height: width === 320 ? 568 : width === 390 ? 844 : 800 });
    assert.equal(await page.getByRole('link', { name: 'Use URL in scanner' }).count(), 0);
    const faqEditor = page.locator('#schema-code-faq');
    const feedback = page.locator('.schema-feedback');
    const back = page.getByRole('button', { name: 'Return to code', exact: true });
    for (const [kind, input, expected] of [
      ['missing', '{"@type":"FAQPage","mainEntity":[]}', /Review the inline question or answer/],
      ['batch', JSON.stringify({ '@type': 'FAQPage', mainEntity: Array.from({ length: 4 }, () => ({ name: 'When?', acceptedAnswer: { text: '' } })) }), /Review the inline question or answer/],
      ['nontext', '{"@type":"FAQPage","mainEntity":[{"name":"Where?","acceptedAnswer":{"text":"Here."}},{"name":"Why?","acceptedAnswer":{"text":false}}]}', /Review the inline question or answer/],
      ['repaired', '{"@type":"FAQPage","mainEntity":[{"name":"Where?","acceptedAnswer":{"text":"Here."}},{"name":"Why?","acceptedAnswer":{"text":"For testing."}}]}', /1 FAQPage declaration/],
      ['typed', '{"@type":"FAQPage","mainEntity":[{"@type":"Question","name":"Why?","acceptedAnswer":{"@type":"Answer","text":"For testing."}}]}', /1 FAQPage declaration/],
      ['graph', '{"@graph":{"@type":"FAQPage","mainEntity":[{"name":"When?","acceptedAnswer":{"text":"Today."}}]}}', /1 FAQPage declaration/],
      ['error', '<script></script>', /Paste JSON only/],
    ]) {
      await faqEditor.fill(input);
      await page.keyboard.press('Tab');
      await page.keyboard.press('Enter');
      await until(() => feedback.evaluateAll(nodes => nodes.some(n => n === document.activeElement)), 'focus pasted ' + kind);
      assert.match(await feedback.innerText(), expected);
      if (kind === 'graph') {
        assert.equal(await page.locator('.schema-source-location code').innerText(), '/@graph');
        assert.equal(await page.getByLabel('Schema repair options').count(), 0);
      }
      if (kind === 'batch') {
        const issue = page.locator('.extract-issue');
        assert.match(await issue.innerText(), /Question 3: check answer text. 1 more question needs review/);
        assert.ok(await issue.evaluate(el => el.scrollWidth <= el.clientWidth));
      }
      if (kind === 'nontext') {
        assert.match(await page.locator('.extract-issue').innerText(), /Question 2: check answer text/);
        assert.equal(await page.getByLabel('Schema repair options').count(), 0);
      }
      if (kind !== 'error') {
        assert.ok(await page.locator('.schema-paste-source').evaluate(el =>
          el.getBoundingClientRect().top > document.querySelector('header').getBoundingClientRect().bottom));
      }
      for (const item of [feedback, back]) {
        if (item === back) await page.keyboard.press('Tab');
        assert.ok(await item.evaluate(el => {
          const r = el.getBoundingClientRect();
          return document.activeElement === el && r.top >= document.querySelector('header').getBoundingClientRect().bottom + 6
            && r.bottom < innerHeight - 6 && r.left >= 6 && r.right <= innerWidth - 6
            && parseFloat(getComputedStyle(el).outlineWidth) >= 2;
        }), kind + ' focused and unobscured at ' + width);
        if (item === feedback) await screenshot('faq-keyboard-' + kind + '-' + width);
      }
      await noOverflow();
      await page.keyboard.press('Enter');
      assert.ok(await faqEditor.evaluate(el => el === document.activeElement && el.getBoundingClientRect().top > document.querySelector('header').getBoundingClientRect().bottom));
      assert.equal(await faqEditor.inputValue(), input);
    }
  }
  checks.push('FAQ keyboard verdict, input error, repair and return to unchanged code at 1280/390/320');
  checks.push('Pasted JSON-LD desktop/mobile/320: local repair/retest, syntax and HTML rejection, no requests or private storage, exact download, clear/mode reset and FAQ focus');

  // Original public fixtures use the real local checker; replacing draft code is explicit.
  const repairModule = { exports: {} };
  vm.runInNewContext(ts.transpileModule(await readFile('lib/schema-repair-examples.ts', 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS } }).outputText, { exports: repairModule.exports });
  for (const width of [1280, 390, 320]) {
    await page.setViewportSize({ width, height: 900 });
    await goto('/tools/schema-checker');
    const requests = [];
    const record = request => requests.push(request.url());
    page.on('request', record);
    const code = page.getByRole('textbox', { name: 'JSON-LD code', exact: true });
    for (const example of repairModule.exports.schemaRepairExamples) {
      const detail = page.locator(`#repair-${example.id}`);
      await detail.locator('summary').click();
      await detail.getByRole('button', { name: 'Load broken input', exact: true }).click();
      assert.equal(await code.inputValue(), example.broken);
      assert.notEqual(await detail.getAttribute('open'), null, 'URL-to-paste handoff preserves the open repair case');
      await until(async () => await code.evaluate(el => el === document.activeElement), 'loading focuses editor after the scheduled animation frame');
      await page.getByRole('button', { name: 'Check pasted JSON-LD', exact: true }).click();
      const finding = example.id === 'json-syntax' ? /syntax errors/ : example.id === 'faq-answer' ? /1 question needs review\. Question 1: check answer text\./ : /Missing checked fields: url/;
      assert.match(await page.locator('.llms-tool-result').innerText(), finding);
      const before = await page.locator('.llms-tool-result').innerText();
      await detail.getByRole('button', { name: 'Load repaired input', exact: true }).click();
      const prompt = page.getByRole('region', { name: 'Replace editor code', exact: true });
      await prompt.waitFor();
      assert.equal(await code.inputValue(), example.broken, 'choosing a replacement preserves current code');
      assert.equal(await page.locator('.llms-tool-result').innerText(), before, 'pending replacement preserves findings');
      await prompt.getByRole('button', { name: 'Keep my code', exact: true }).click();
      assert.equal(await code.inputValue(), example.broken);
      await detail.getByRole('button', { name: 'Load repaired input', exact: true }).click();
      await prompt.getByRole('button', { name: 'Replace editor code', exact: true }).click();
      assert.equal(await code.inputValue(), example.fixed);
      assert.equal(await page.locator('.llms-tool-result').count(), 0, 'replacement clears stale findings');
      await page.getByRole('button', { name: 'Check pasted JSON-LD', exact: true }).click();
      assert.doesNotMatch(await page.locator('.llms-tool-result').innerText(), /Missing checked fields:/);
      if (example.id === 'graph-coverage') assert.match(await page.locator('.llms-tool-result').innerText(), /some types unassessed/);
      const ready = page.waitForEvent('download');
      await page.getByRole('button', { name: 'Download JSON', exact: true }).click();
      assert.equal(await readFile(await (await ready).path(), 'utf8'), example.fixed);
      await noOverflow();
      await screenshot(`schema-repair-${example.id}-${width}`, true);
      await detail.scrollIntoViewIfNeeded();
      await detail.screenshot({ path: `${output}/schema-repair-case-${example.id}-${width}.png`, animations: 'disabled' });
      await page.getByRole('button', { name: 'Clear code', exact: true }).click();
      assert.equal(await detail.getAttribute('open'), null, 'explicit clear resets gallery state');
    }
    assert.deepEqual(requests, [], 'repair examples never submit code or fetch contexts');
    page.off('request', record);
  }
  checks.push('Runnable schema repair gallery at 1280/390/320: actual syntax/FAQ/graph findings, keep-or-replace confirmation, exact fixed input/export, stale-result clearing, honest unassessed neighbor and zero requests');

  // Schema coverage is different from JSON syntax. All responses are synthetic and local.
  let destinationChanged = false;
  let schemaOutcome = 'unsupported';
  let templateBlocks;
  const checkedEntity = { type: 'Organization', source: { block: 1, pointer: '' }, rulesChecked: true, missingRequired: [], missingRecommended: [] };
  const unassessedEntity = { type: 'Recipe', rulesChecked: false, missingRequired: [], missingRecommended: [] };
  const schemaFixtures = {
    faqMissing: { title: 'Checked fields need review', tone: 'warn', entities: [{ ...checkedEntity, type: 'FAQPage', faqEntryCount: 2, missingRequired: ['Question 2: acceptedAnswer.text'] }] },
    unsupported: { title: 'Types detected; field checks unavailable', tone: 'warn', entities: [unassessedEntity] },
    mixed: { title: 'Checked fields present; some types unassessed', tone: 'warn', entities: [checkedEntity, unassessedEntity] },
    checked: { title: 'Checked fields present', tone: 'good', entities: [checkedEntity] },
    missing: { title: 'Checked fields need review', tone: 'warn', entities: [{ ...checkedEntity, missingRequired: ['url'] }] },
    located: { title: 'Checked fields need review', tone: 'warn', entities: [{ ...checkedEntity, source: { block: 2, pointer: '/@graph/1' }, missingRequired: ['url'] }, { ...checkedEntity, source: { block: 3, pointer: '/0' } }] },
    deep: { title: 'Checked fields present', tone: 'good', entities: [{ ...checkedEntity, source: { block: 2 } }] },
    long: { title: 'Checked fields present', tone: 'good', entities: [{ ...checkedEntity, source: { block: 2, pointer: '/@graph/0'.repeat(56) } }] },
    untyped: { title: 'JSON parsed; no typed entities found', tone: 'warn', entities: [] },
    syntax: { title: 'JSON-LD syntax errors found', tone: 'bad', entities: [checkedEntity] },
    absent: { title: 'No JSON-LD blocks found', tone: 'warn', entities: [] },
  };
  await page.route('**/api/tools/schema-checker', async route => {
    assert.equal(route.request().method(), 'POST');
    assert.equal(route.request().postDataJSON().url, 'https://schema.example.invalid/page');
    if (schemaOutcome === 'error') return route.fulfill({ status: 502, contentType: 'application/json', body: JSON.stringify({ error: 'Synthetic schema fetch unavailable. Try again.' }) });
    const entities = schemaOutcome === 'faq' ? [{ type: 'FAQPage', faqEntryCount: 1, source: { block: 2, pointer: '/@graph/0' }, rulesChecked: true, missingRequired: [], missingRecommended: [] }] : schemaFixtures[schemaOutcome].entities;
    const types = entities.map(entity => entity.type);
    const blocks = schemaOutcome === 'absent' ? [] : [{ index: 1, valid: true, types }];
    if (['located', 'deep', 'long', 'faq'].includes(schemaOutcome)) {
      blocks.splice(0, blocks.length, { index: 1, valid: true, types: [] }, { index: 2, valid: true, types: schemaOutcome === 'located' ? ['Organization'] : types });
      if (schemaOutcome === 'located') blocks.push({ index: 3, valid: true, types: ['Organization'] });
    }
    if (schemaOutcome === 'syntax') blocks.push({ index: 2, valid: false, types: [], error: 'Synthetic JSON parse error' });
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ url: 'https://schema.example.invalid/page', destinationChanged, blocks, types, entities, suggestions: [], templateBlocks }) });
  });
  for (const width of [1280, 390, 320]) {
    await page.setViewportSize({ width, height: 900 });
    await goto('/tools/schema-checker');
    assert.equal(await page.locator('link[rel="canonical"]').getAttribute('href'), 'https://www.aeocheck.co/tools/schema-checker');
    await page.getByRole('textbox', { name: 'Page URL', exact: true }).fill('https://schema.example.invalid/page');
    for (const outcome of Object.keys(schemaFixtures)) {
      schemaOutcome = outcome;
      await page.getByRole('button', { name: 'Check schema', exact: true }).click();
      await until(async () => await page.locator('.crawler-verdict strong').textContent() === schemaFixtures[outcome].title, 'schema coverage summary');
      assert(await page.locator(`.crawler-verdict-${schemaFixtures[outcome].tone}`).count() === 1);
      assert.equal(await page.getByLabel('Schema repair options').count(), Number(['faqMissing', 'missing', 'located', 'syntax'].includes(outcome)));
      const coverage = page.locator('.schema-check-coverage');
      assert.equal(await coverage.innerText(), `Field checklists applied to ${schemaFixtures[outcome].entities.filter(entity => entity.rulesChecked).length} of ${schemaFixtures[outcome].entities.length} extracted top-level/@graph type declarations.`);
      assert.match(await page.locator('.crawler-verdict').innerText(), /Nested entities are not generally inspected/);
      // Document overflow can miss clipped inline text: check every rendered glyph in the
      // coverage paragraph after each result transition, at desktop and both mobile widths.
      const clippedCharacters = await coverage.evaluate(el => {
        const bounds = el.getBoundingClientRect();
        const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
        const clipped = [];
        while (walker.nextNode()) {
          const text = walker.currentNode;
          for (let i = 0; i < text.textContent.length; i++) {
            if (!text.textContent[i].trim()) continue;
            const range = document.createRange();
            range.setStart(text, i);
            range.setEnd(text, i + 1);
            for (const rect of range.getClientRects()) {
              if (rect.left < bounds.left - 1 || rect.right > bounds.right + 1 || rect.top < bounds.top - 1 || rect.bottom > bounds.bottom + 1) clipped.push(text.textContent[i]);
            }
          }
        }
        return clipped;
      });
      assert.deepEqual(clippedCharacters, [], `${outcome} coverage glyphs stay within their paragraph at ${width}px`);
      if (outcome === 'unsupported' || outcome === 'mixed') {
        const recipe = page.locator('.extract-list li').filter({ has: page.getByText('Recipe', { exact: true }) });
        assert.match(await recipe.innerText(), /properties were not assessed/);
        assert.equal(await recipe.getAttribute('class'), null);
      }
      if (outcome === 'located') await until(async () => (await page.locator('.schema-source-location').first().textContent()).includes('block 2'), 'located schema response');
      if (outcome === 'long') await until(async () => (await page.locator('.schema-source-location').first().textContent()).includes('/@graph/0'.repeat(56)), 'long source pointer response');
      const locations = await page.locator('.schema-source-location').allTextContents();
      if (outcome === 'located') {
        assert.match(locations[0], /JSON-LD block 2.*\/@graph\/1/);
        assert.match(locations[1], /JSON-LD block 3.*\/0/);
      }
      if (outcome === 'unsupported') assert.match(locations[0], /Source location unavailable/);
      if (outcome === 'checked') assert.match(locations[0], /block 1.*root/);
      if (outcome === 'deep') assert.match(locations[0], /block 2.*path unavailable/);
      if (outcome === 'untyped' || outcome === 'absent') assert.equal(await page.locator('.extract-list').count(), 0);
      if (outcome === 'syntax') assert.match(await page.locator('.extract-list').first().innerText(), /not valid JSON/);
      assert.equal(await page.getByRole('link', { name: 'Schema Markup Validator', exact: true }).getAttribute('href'), 'https://validator.schema.org/');
      await noOverflow();
      if (['unsupported', 'mixed', 'untyped', 'checked', 'located', 'deep', 'long'].includes(outcome)) await screenshot(`schema-${outcome}-${width}`, true);
    }
    schemaOutcome = 'error';
    await page.getByRole('button', { name: 'Check schema', exact: true }).click();
    await page.getByRole('alert').filter({ hasText: 'Synthetic schema fetch unavailable' }).waitFor();
    assert.equal(await page.locator('.llms-tool-result').count(), 0, 'failed retry must not show stale coverage');
    await noOverflow();
    schemaOutcome = 'faq';
    await goto('/tools/faq-schema-validator');
    await page.getByRole('textbox', { name: 'Page URL', exact: true }).fill('https://schema.example.invalid/page');
    await page.getByRole('button', { name: 'Check FAQ schema', exact: true }).click();
    await until(async () => await page.locator('.crawler-verdict strong').textContent() === '1 FAQPage declaration found with required fields', 'FAQ mode remains focused');
    assert.equal(await page.getByText('Types detected; field checks unavailable', { exact: true }).count(), 0);
    assert.match(await page.locator('.schema-source-location').innerText(), /block 2.*\/@graph\/0/);
    const exampleCode = page.getByLabel('Illustrative FAQPage JSON-LD', { exact: true });
    const snippet = await exampleCode.innerText();
    const example = JSON.parse(snippet.replace(/^<script[^>]*>\s*/, '').replace(/\s*<\/script>$/, ''));
    assert.equal(example.mainEntity[0].name, await page.locator('.faq-worked-copy h3').innerText());
    assert.equal(example.mainEntity[0].acceptedAnswer.text, await page.locator('.faq-worked-copy p').innerText());
    assert.equal(await page.locator('script[type="application/ld+json"]').count(), 1, 'displayed example must remain inert');
    assert.match(await page.locator('#faq-next-heading').innerText(), /What should I fix/);
    assert.equal(await page.getByRole('link', { name: 'run a free AEO scan', exact: true }).getAttribute('href'), '/#scanner');
    assert.equal(await page.getByRole('link', { name: 'Schema Markup Validator', exact: true }).getAttribute('href'), 'https://validator.schema.org/');
    assert.equal(await page.locator('link[rel="canonical"]').getAttribute('href'), 'https://www.aeocheck.co/tools/faq-schema-validator');
    await noOverflow();
    if (width !== 320) {
      await page.locator('section[aria-labelledby="faq-example-heading"]').screenshot({ path: `${output}/faq-example-${width}.png`, animations: 'disabled' });
      await page.locator('section[aria-labelledby="faq-next-heading"]').screenshot({ path: `${output}/faq-next-${width}.png`, animations: 'disabled' });
      await screenshot(`faq-guide-${width}`, true);
    }
    const help = page.getByLabel('Schema repair options');
    assert.equal(await help.count(), 0);
    schemaOutcome = 'faqMissing';
    const checkFAQ = page.getByRole('button', { name: 'Check FAQ schema', exact: true });
    await checkFAQ.click();
    await help.waitFor();
    const comparison = page.getByRole('region', { name: 'FAQ retest comparison' });
    await comparison.getByText('With field issues 0 → 1').waitFor();
    schemaOutcome = 'faq';
    await checkFAQ.press('Enter');
    await comparison.getByText('With field issues 1 → 0').waitFor();
    const pairs = comparison.locator('p span');
    await comparison.getByText(/mainEntity entries 2 → 1/).waitFor();
    await comparison.getByText(/Fewer entries/).waitFor();
    assert.equal(await pairs.count(), 4);
    // A single rendered line can contain several inline fragments.
    assert(await pairs.evaluateAll(items => items.every(item => {
      const lines = new Set(Array.from(item.getClientRects(), rect => Math.round(rect.top)));
      return lines.size === 1 && getComputedStyle(item).whiteSpace === 'nowrap';
    })));
    assert.equal(await help.count(), 0);
    await noOverflow();
    await comparison.screenshot({ path: `${output}/faq-retest-${width}.png`, animations: 'disabled' });
    destinationChanged = true;
    schemaOutcome = 'faqMissing';
    await checkFAQ.click();
    const redirectNote = page.getByText(/This URL redirected/);
    await redirectNote.waitFor();
    assert.equal(await comparison.count(), 0);
    assert.equal(await help.count(), 0);
    await noOverflow();
    schemaOutcome = 'faq';
    await checkFAQ.click();
    await redirectNote.waitFor();
    assert.equal(await page.getByText('Use URL in scanner', { exact: true }).count(), 0);
    assert.equal(await comparison.count(), 0);
    destinationChanged = false;
    schemaOutcome = 'absent';
    templateBlocks = 1;
    await checkFAQ.click();
    await page.getByText('JSON-LD found only inside HTML templates', { exact: true }).waitFor();
    const templateNote = page.getByText(/Excluded 1 JSON-LD script inside/);
    await templateNote.waitFor();
    assert.equal(await comparison.count(), 0);
    assert.equal(await help.count(), 0);
    assert.equal(await page.getByText('Use URL in scanner', { exact: true }).count(), 0);
    await noOverflow();
    templateBlocks = undefined;
    await checkFAQ.click();
    await templateNote.waitFor({ state: 'detached' });
    await comparison.getByText(/Missing markup cannot confirm a repair/).waitFor();
    schemaOutcome = 'syntax';
    await checkFAQ.click();
    await page.getByText('FAQ check incomplete: invalid JSON', { exact: true }).waitFor();
    await page.getByText(/Invalid JSON can hide FAQPage markup/).waitFor();
    await comparison.getByText(/Invalid JSON can hide declarations/).waitFor();
    await noOverflow();
    schemaOutcome = 'error';
    await checkFAQ.click();
    await page.locator('.llms-tool-error').waitFor();
    assert.equal(await comparison.count(), 0);
    schemaOutcome = 'faqMissing';
    await checkFAQ.click();
    await help.waitFor();
    assert.equal(await comparison.count(), 0);
    const input = page.getByRole('textbox', { name: 'Page URL', exact: true });
    await input.fill('https://other.invalid');
    assert.equal(await help.count(), 0);
    await input.fill('https://schema.example.invalid/page');
    await checkFAQ.click();
    await help.locator('summary').click();
    assert(await help.evaluate(el => parseFloat(getComputedStyle(el).paddingLeft) >= 14 && parseFloat(getComputedStyle(el).rowGap) >= 8), 'Keep repair text clear of the card edges');
    assert.match(await help.innerText(), /visible FAQ/);
    const pricing = help.getByRole('link');
    assert.equal(await pricing.getAttribute('href'), path + '#scope');
    await noOverflow();
    await help.screenshot({ path: `${output}/repair-help-${width}.png`, animations: 'disabled' });
    await pricing.click();
    await page.waitForURL(origin + path + '#scope');
    await page.locator('#scope').waitFor();
    assert.equal(await page.evaluate(() => document.referrer), '');
    assert.equal(await page.locator('#service-website').inputValue(), '');
    assert.equal((await funnelEvents()).length, 0);

    schemaOutcome = 'faq';
    await goto('/tools/faq-schema-validator');
    const checkedAddress = 'https://schema.example.invalid/page';
    await input.fill(checkedAddress);
    await checkFAQ.click();
    const openScanner = page.getByRole('link', { name: 'Use URL in scanner', exact: true });
    await openScanner.waitFor();
    assert.equal(await openScanner.getAttribute('href'), '/#scanner');
    await openScanner.evaluate(el => el.scrollIntoView({ block: 'center', behavior: 'instant' }));
    await screenshot('faq-scanner-link-' + width);
    const unexpected = [];
    const guard = request => {
      if (request.method() !== 'GET' || JSON.stringify([request.url(), request.headers(), request.postData()]).includes('schema.example.invalid')) unexpected.push('unexpected request');
    };
    page.on('request', guard);
    await openScanner.press('Enter');
    await page.waitForURL(origin + '/#scanner');
    const draft = page.getByLabel('Website URL to scan', { exact: true });
    await until(async () => await draft.inputValue() === checkedAddress && await draft.evaluate(el => el === document.activeElement), 'editable scanner draft');
    assert.equal(await page.evaluate(() => JSON.stringify([localStorage, sessionStorage, window.dataLayer]).includes('schema.example.invalid')), false);
    await noOverflow();
    await screenshot('faq-scanner-draft-' + width);
    await page.reload({ waitUntil: 'networkidle' });
    assert.equal(await draft.inputValue(), '');
    page.off('request', guard);
    assert.deepEqual(unexpected, []);
  }
  checks.push('FAQ URL opens an editable scanner draft once without auto-submission or storage');
  checks.push('Repair help only for actionable URL findings, static scope link, no submission or carried input');
  await page.unroute('**/api/tools/schema-checker');
  checks.push('Schema checker desktop/mobile: explicit top-level/@graph checked/unassessed coverage and glyph bounds at 1280/390/320, mixed and untyped/absent/syntax states, valid checklist result, failed retry without stale coverage, official validator links; block/root/array/graph/deep/legacy source locations; shared FAQ mode preserved with worked-example parity, inert code, fix guidance and scanner journey');

  // Meta robots verdicts are HTML evidence, not proof of indexability.
  let metaOutcome = 'generic';
  const metaFixtures = {
    generic: { status: 'fail', detail: 'An inspected generic robots meta tag contains noindex or none. This requests exclusion from search indexing when crawlers can read it. robots="index, noindex"' },
    googlebot: { status: 'fail', detail: "An inspected Googlebot meta tag contains noindex or none. This requests exclusion from Google Search indexing; it does not establish other engines' behavior. googlebot=\"index, noindex\"" },
    clear: { status: 'pass', detail: 'No noindex or none directive detected in the inspected generic/Googlebot HTML meta tags. This is not confirmation that the page can be indexed.' },
  };
  await page.route('**/api/tools/meta-tag-checker', route => {
    assert.equal(route.request().postDataJSON().url, 'https://meta.example.invalid/page');
    if (metaOutcome === 'error') return route.fulfill({ status: 502, contentType: 'application/json', body: JSON.stringify({ error: 'Synthetic meta fetch unavailable. Try again.' }) });
    const fixture = metaFixtures[metaOutcome];
    return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({
      url: 'https://meta.example.invalid/page',
      ...(metaOutcome === 'googlebot' ? {} : { fetchedUrl: 'https://destination.example.invalid/articles/page' }),
      values: { title: 'Example page title', description: 'Example page description', ogTitle: 'Example social title', ogDescription: 'Example social description', ogImage: '' },
      checks: [...(metaOutcome === 'generic' ? [{ id: 'canonical_multiple', label: 'Multiple canonical links', status: 'warn', detail: 'Found 2 canonical links in the HTML head.' }] : []), { id: 'robots_meta', label: 'Robots meta tags (generic / Googlebot)', status: fixture.status, detail: fixture.detail }],
    }) });
  });
  for (const width of [1280, 390]) {
    await page.setViewportSize({ width, height: 900 });
    await goto('/tools/meta-tag-checker');
    assert.equal(await page.locator('link[rel="canonical"]').getAttribute('href'), 'https://www.aeocheck.co/tools/meta-tag-checker');
    await page.getByRole('textbox', { name: 'Page URL', exact: true }).fill('https://meta.example.invalid/page');
    for (const outcome of Object.keys(metaFixtures)) {
      metaOutcome = outcome;
      await page.getByRole('button', { name: 'Check meta tags', exact: true }).click();
      await until(async () => (await page.locator('.extract-list').innerText()).includes(metaFixtures[outcome].detail), 'meta robots result');
      const panel = page.getByLabel('Canonical repair options');
      assert.equal(await panel.count(), outcome === 'generic' ? 1 : 0);
      if (outcome === 'generic') {
        assert.match(await panel.innerText(), /Test a second page/);
        assert.equal(await panel.locator('details').evaluate(el => el.open), false);
        await panel.locator('summary').click();
        const scope = panel.getByRole('link', { name: 'Review scope and pricing' });
        assert.equal(await scope.getAttribute('href'), '/services/aeo-geo-implementation#scope');
        assert.equal(await scope.getAttribute('referrerpolicy'), 'no-referrer');
        assert.equal(await panel.locator('form').count(), 0);
      }
      assert.match(await page.locator('.crawler-verdict').innerText(), /HTTP X-Robots-Tag headers/);
      assert.match(await page.locator('.crawler-verdict').innerText(), /actual indexing are not verified/);
      assert.equal(await page.getByLabel('Illustrative search result preview', { exact: true }).count(), 1);
      assert.match(await page.locator('.crawler-verdict').innerText(), /Requested page: https:\/\/meta\.example\.invalid\/page/);
      assert((await page.locator('.crawler-verdict').innerText()).includes(outcome === 'googlebot' ? 'Fetched page: Unavailable in this response' : 'Fetched page: https://destination.example.invalid/articles/page'));
      assert.equal(await page.locator('.meta-serp-url').textContent(), outcome === 'googlebot' ? 'Fetched host unavailable' : 'destination.example.invalid');
      assert.equal(await page.locator('.meta-card-body span').first().textContent(), outcome === 'googlebot' ? 'Fetched host unavailable' : 'destination.example.invalid');
      assert.equal(await page.getByLabel('Illustrative social card preview', { exact: true }).count(), 1);
      assert.equal(await page.locator('.extract-list .is-blocked').count(), outcome === 'clear' ? 0 : 1);
      assert.equal(await page.locator('.llms-tool-cta a').getAttribute('href'), '/#scanner');
      await noOverflow();
      await screenshot(`meta-${outcome}-${width}`, true);
    }
    metaOutcome = 'error';
    await page.getByRole('button', { name: 'Check meta tags', exact: true }).click();
    await page.getByRole('alert').filter({ hasText: 'Synthetic meta fetch unavailable' }).waitFor();
    assert.equal(await page.locator('.llms-tool-result').count(), 0, 'failed meta retry must not show old result');
    await noOverflow();
  }
  metaOutcome = 'clear';
  for (const width of [1280, 390, 320]) {
    await page.setViewportSize({ width, height: 900 });
    await goto('/tools/open-graph-checker');
    await page.getByRole('textbox', { name: 'Page URL', exact: true }).fill('https://meta.example.invalid/page');
    await page.getByRole('button', { name: 'Check meta tags', exact: true }).click();
    await page.locator('.llms-tool-result').waitFor();
    assert.equal(await page.locator('.meta-serp-url').textContent(), 'destination.example.invalid');
    assert((await page.locator('.crawler-verdict').innerText()).includes('Fetched page: https://destination.example.invalid/articles/page'));
    assert.equal(await page.locator('link[rel="canonical"]').getAttribute('href'), 'https://www.aeocheck.co/tools/open-graph-checker');
    await noOverflow();
    const sourceBounds = await page.locator('.crawler-verdict-meta').evaluateAll(nodes => nodes.flatMap(node => {
      const range = document.createRange(); range.selectNodeContents(node);
      return [...range.getClientRects()].map(rect => ({ left: rect.left, right: rect.right }));
    }));
    assert(sourceBounds.every(rect => rect.left >= 0 && rect.right <= width + 1), 'Source URL text must fit viewport');
    await screenshot(`open-graph-source-${width}`, true);
  }
  await page.unroute('**/api/tools/meta-tag-checker');
  checks.push('Meta/Open Graph source evidence: fetched-host versus legacy unknown states, requested identity, redirect-source labels at 1280/390/320; meta checker generic/Googlebot restriction versus scoped no-noindex finding, HTML/header/crawl/indexing limits, illustrative previews, scanner link and failed retry without stale result');

  // Image references belong to the fetched page, never this tool's origin.
  const imageCases = [
    { name: 'relative', raw: 'cover.svg', expected: 'https://destination.example.invalid/articles/cover.svg' },
    { name: 'root', raw: '/images/cover.svg', expected: 'https://destination.example.invalid/images/cover.svg' },
    { name: 'base', raw: 'cover.svg', base: '../media/', expected: 'https://destination.example.invalid/media/cover.svg' },
    { name: 'protocol', raw: '//images.example.invalid/cover.svg', expected: 'https://images.example.invalid/cover.svg' },
    { name: 'long', raw: `/images/${'long-segment-'.repeat(24)}cover.svg`, expected: `https://destination.example.invalid/images/${'long-segment-'.repeat(24)}cover.svg` },
    { name: 'legacy-relative', raw: '/cover.svg', legacy: true, expected: null },
    { name: 'legacy-absolute', raw: 'https://images.example.invalid/cover.svg', legacy: true, expected: 'https://images.example.invalid/cover.svg' },
    { name: 'unsupported', raw: 'data:image/svg+xml,synthetic', expected: null },
    { name: 'credentials', raw: 'https://user:pass@images.example.invalid/cover.svg', expected: null },
    { name: 'failed', raw: 'cover.svg', expected: 'https://destination.example.invalid/articles/cover.svg', fail: true },
    { name: 'recovered', raw: 'cover.svg', base: 'https://images.example.invalid/media/', expected: 'https://images.example.invalid/media/cover.svg' },
  ];
  let imageCase = imageCases[0];
  const imageRequests = [];
  const routeImages = route => {
    if (route.request().resourceType() !== 'image') return route.fallback();
    const request = route.request();
    imageRequests.push(request.url());
    assert.equal(request.url(), imageCase.expected, 'only the resolved synthetic image is requested');
    assert(!request.headers().referer, 'image previews keep no-referrer');
    if (imageCase.fail) return route.abort();
    return route.fulfill({ status: 200, contentType: 'image/svg+xml', body: '<svg xmlns="http://www.w3.org/2000/svg" width="640" height="336"><rect width="640" height="336" fill="#245c72"/><text x="32" y="176" fill="white" font-size="32">Synthetic preview fixture</text></svg>' });
  };
  await page.route('**/*', routeImages);
  await page.route('**/api/tools/meta-tag-checker', route => route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({
    url: 'https://meta.example.invalid/page',
    ...(imageCase.legacy ? {} : { fetchedUrl: 'https://destination.example.invalid/articles/page' }),
    values: { title: 'Synthetic image source example', description: 'Original preview fixture.', ogTitle: 'Synthetic preview', ogDescription: 'Resolved from returned HTML evidence.', ogImage: imageCase.raw, ...(imageCase.base !== undefined ? { baseHref: imageCase.base } : {}) },
    checks: [{ id: 'og_image', label: 'Open Graph image', status: 'pass', detail: 'Fixture field-presence result; image rendering does not alter grading.' }],
  }) }));
  for (const tool of ['meta-tag-checker', 'open-graph-checker']) {
    for (const width of [1280, 390, 320]) {
      await page.setViewportSize({ width, height: 900 });
      await goto(`/tools/${tool}`);
      await page.getByRole('textbox', { name: 'Page URL', exact: true }).fill('https://meta.example.invalid/page');
      for (const sample of imageCases) {
        // Unique fixture URLs prevent Chromium's decoded-image reuse from skipping the request assertion.
        const suffix = `?fixture=${tool}-${width}-${sample.name}`;
        const fixture = { ...sample, raw: sample.expected ? sample.raw + suffix : sample.raw, expected: sample.expected ? sample.expected + suffix : null };
        imageCase = fixture;
        const count = imageRequests.length;
        await page.getByRole('button', { name: 'Check meta tags', exact: true }).click();
        const source = page.locator('.meta-image-source');
        await until(async () => await source.count() === 1 && (await source.innerText()).includes(`og:image value: ${fixture.raw}`) && (await source.innerText()).includes(`Preview image URL: ${fixture.expected ?? "Unavailable:"}`), 'image source evidence');
        const img = page.locator('.meta-card img');
        if (fixture.expected && !fixture.fail) {
          await until(async () => await img.count() === 1 && await img.evaluate(node => node.complete && node.naturalWidth > 0), 'resolved image loaded');
          assert.equal(await img.getAttribute('src'), fixture.expected);
          assert.equal(imageRequests.length, count + 1);
        } else {
          await page.getByText(fixture.fail ? 'og:image could not be loaded' : 'Image preview unavailable', { exact: true }).waitFor();
          assert.equal(await img.count(), 0);
          assert.equal(imageRequests.length, count + (fixture.fail ? 1 : 0));
        }
        assert((await source.innerText()).includes(`Preview image URL: ${fixture.expected ?? 'Unavailable:'}`));
        assert.match(await source.innerText(), /CSP, rendered changes and platform image selection are not reproduced/);
        assert.equal(await page.locator('.extract-list .is-allowed').count(), 1, 'image loading never changes the scanner field grade');
        await noOverflow();
        const bounds = await source.evaluate(node => { const range = document.createRange(); range.selectNodeContents(node); return [...range.getClientRects()].map(r => ({ left: r.left, right: r.right })); });
        assert(bounds.every(r => r.left >= 0 && r.right <= width + 1), 'raw and resolved source text fits');
        if (['base', 'long', 'legacy-relative', 'failed', 'recovered'].includes(fixture.name)) await screenshot(`meta-image-${tool}-${fixture.name}-${width}`, true);
      }
    }
  }
  await page.unroute('**/*', routeImages);
  await page.unroute('**/api/tools/meta-tag-checker');
  checks.push('Meta/Open Graph image references at 1280/390/320: fetched-directory/root/protocol/base resolution, raw evidence, exact intercepted image URL with no referrer, legacy unknown/absolute, unsupported schemes/credentials without request, failed image and successful retry; no live image fetch, field grades unchanged');

  let sitemapOutcome = 'complete';
  const sitemapFixtures = {
    complete: { kind: 'index', urlCount: 60000, indexCoverage: { listed: 2, selected: 2, parsed: 2 }, children: [{ url: 'https://sitemap.example.invalid/a.xml', urlCount: 30000 }, { url: 'https://sitemap.example.invalid/b.xml', urlCount: 30000 }], issues: [], tone: 'good' },
    partial: { kind: 'index', urlCount: 10, indexCoverage: { listed: 6, selected: 5, parsed: 5 }, issues: [], tone: 'warn' },
    failed: { kind: 'index', urlCount: 3, indexCoverage: { listed: 2, selected: 2, parsed: 1 }, issues: [{ level: 'error', message: 'Synthetic child could not be fetched.' }], tone: 'bad' },
    legacy: { kind: 'index', urlCount: 3, issues: [], tone: 'warn' },
    invalidDate: { kind: 'urlset', urlCount: 1, withLastmod: 1, issues: [{ level: 'warning', message: '1 lastmod value is not a valid date (for example \"2026-02-30\"). Use YYYY-MM-DD.' }], tone: 'warn' },
    file: { kind: 'urlset', urlCount: 3, issues: [], tone: 'good' },
  };
  await page.route('**/api/tools/sitemap-checker', route => {
    assert.equal(route.request().postDataJSON().url, 'https://sitemap.example.invalid');
    if (sitemapOutcome === 'error') return route.fulfill({ status: 502, contentType: 'application/json', body: JSON.stringify({ error: 'Synthetic sitemap fetch unavailable.' }) });
    return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({
      origin: 'https://sitemap.example.invalid', found: true, sitemapUrl: 'https://sitemap.example.invalid/sitemap.xml', withLastmod: 0, uniqueUrlCount: sitemapFixtures[sitemapOutcome].urlCount, ...sitemapFixtures[sitemapOutcome],
    }) });
  });
  for (const width of [1280, 390]) {
    await page.setViewportSize({ width, height: 900 });
    await goto('/tools/sitemap-checker');
    const paintContext = await page.locator('.llms-tool').evaluate(el => {
      const rows = [];
      for (let node = el; node; node = node.parentElement) {
        const style = getComputedStyle(node);
        rows.push({ tag: node.tagName, className: node.className, transform: style.transform, animation: style.animationName, filter: style.filter, backdrop: style.backdropFilter });
      }
      return rows;
    });
    await writeFile(`${output}/sitemap-paint-${width}.json`, JSON.stringify(paintContext, null, 2));
    assert.equal(await page.locator('link[rel="canonical"]').getAttribute('href'), 'https://www.aeocheck.co/tools/sitemap-checker');
    await page.getByRole('textbox', { name: 'Website URL', exact: true }).fill('https://sitemap.example.invalid');
    for (const outcome of Object.keys(sitemapFixtures)) {
      sitemapOutcome = outcome;
      await page.getByRole('button', { name: 'Check sitemap', exact: true }).click();
      const fixture = sitemapFixtures[outcome];
      await until(async () => (await page.locator('.crawler-verdict strong').textContent()) === (fixture.kind === 'index' ? `Sitemap index: ${fixture.urlCount} URLs in parsed children` : `Sitemap found: ${fixture.urlCount} URL${fixture.urlCount === 1 ? '' : 's'}`), 'sitemap scoped total');
      if (fixture.kind === 'index') await until(async () => { const text = await page.locator('.sitemap-index-coverage').textContent(); return fixture.indexCoverage ? text.startsWith(`Parsed ${fixture.indexCoverage.parsed} of ${fixture.indexCoverage.listed}`) : text.includes('coverage is unavailable'); }, 'sitemap coverage transition');
      assert.equal(await page.locator(`.crawler-verdict-${fixture.tone}`).count(), 1);
      if (fixture.indexCoverage) assert.equal(await page.locator('.sitemap-index-coverage').innerText(), `Parsed ${fixture.indexCoverage.parsed} of ${fixture.indexCoverage.listed} listed child entries; ${fixture.indexCoverage.selected} selected within the five-child limit. Totals cover parsed children only.`);
      if (outcome === 'legacy') assert.match(await page.locator('.sitemap-index-coverage').innerText(), /coverage is unavailable/);
      if (outcome === 'invalidDate') assert.match(await page.locator('.llms-tool-result').innerText(), /2026-02-30/);
      if (outcome === 'file') assert.equal(await page.locator('.sitemap-index-coverage').count(), 0);
      assert.match(await page.locator('.crawler-verdict').innerText(), /not a full XML schema validation/);
      assert.equal(await page.locator('.llms-tool-cta a').getAttribute('href'), '/#scanner');
      await noOverflow();
      // Fixed-viewport captures avoid full-page viewport expansion during a result
      // transition. Review both the verdict and its lower child/action neighbors.
      if (outcome !== 'file') {
        await page.locator('.crawler-verdict').scrollIntoViewIfNeeded();
        await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
        await screenshot(`sitemap-${outcome}-${width}`);
        await page.locator('.llms-tool-cta').scrollIntoViewIfNeeded();
        await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
        await screenshot(`sitemap-${outcome}-lower-${width}`);
        assert.deepEqual(page.viewportSize(), { width, height: 900 });
      }
    }
    sitemapOutcome = 'error';
    await page.getByRole('button', { name: 'Check sitemap', exact: true }).click();
    await page.getByRole('alert').filter({ hasText: 'Synthetic sitemap fetch unavailable.' }).waitFor();
    assert.equal(await page.locator('.llms-tool-result').count(), 0, 'failed sitemap retry clears prior totals');
  }
  await page.unroute('**/api/tools/sitemap-checker');
  checks.push('Sitemap index desktop/mobile: totals scoped to parsed children, selected/listed coverage and partial/failed/legacy caution, 60000 combined URLs without file-limit claim, impossible lastmod warning, standalone control, scanner link and failed retry clearing');

  for (const width of [1280, 390, 320]) {
    await page.setViewportSize({ width, height: 900 });
    await goto('/tools#schema-toolkit');
    const toolkit = page.getByRole('region', { name: 'Schema Toolkit: build, check and repair JSON-LD', exact: true });
    await toolkit.waitFor();
    assert.equal(await toolkit.locator('ol > li').count(), 3);
    await noOverflow();
    const outside = await toolkit.evaluate(el => {
      const range = document.createRange(); range.selectNodeContents(el);
      return [...range.getClientRects()].some(r => r.left < -1 || r.right > innerWidth + 1);
    });
    assert.equal(outside, false, 'Toolkit text fits the viewport');
    await screenshot(`schema-toolkit-${width}`, true);
    await toolkit.getByRole('link', { name: 'Check your JSON-LD', exact: true }).click();
    await page.waitForURL(origin + '/tools/schema-checker');
    assert.match(await page.locator('meta[name="description"]').getAttribute('content'), /paste JSON-LD locally/);
    await page.getByRole('button', { name: 'Paste JSON-LD', exact: true }).click();
    await page.getByRole('textbox', { name: 'JSON-LD code', exact: true }).waitFor();
    await goto('/tools/faq-schema-validator');
    assert.match(await page.locator('meta[name="description"]').getAttribute('content'), /paste code locally/);
    await page.getByRole('link', { name: 'Schema Toolkit', exact: true }).click();
    await page.waitForURL(origin + '/tools#schema-toolkit');
    await noOverflow();
  }
  checks.push('Schema Toolkit discovery at 1280/390/320: server-rendered task path, text bounds, existing canonical checker/paste entry, matching metadata and FAQ return journey');
  // Render only synthetic scan rows with dashboard styles. No authenticated session.
  {
    await goto('/dashboard');
    const styles = await page.locator('link[rel="stylesheet"]').evaluateAll(links => links.map(link => link.outerHTML).join(''));
    const rows = await readFile(`${output}/dashboard-rows.html`, 'utf8');
    await page.setContent(`<html><head>${styles}</head><body><div class="dashboard-report-list" style="padding:16px;max-width:860px">${rows}</div></body></html>`, { waitUntil: 'networkidle' });
    const links = page.locator('.dashboard-report-link');
    assert.equal(await links.count(), 3);
    assert.equal(await links.nth(1).getAttribute('href'), '/report?id=repeat');
    assert.notEqual(await links.first().locator('time').innerText(), await links.nth(1).locator('time').innerText());
    for (const width of [1280, 390, 320]) {
      await page.setViewportSize({ width, height: 900 });
      await links.first().focus();
      await page.keyboard.press('Tab');
      assert(await links.nth(1).evaluate(el => el.matches(':focus-visible') && getComputedStyle(el).outlineColor === 'rgb(0, 229, 160)'));
      assert(await links.locator('strong').evaluateAll(labels => labels.every(el => el.scrollWidth <= el.clientWidth + 1)));
      await noOverflow();
      await screenshot('dashboard-progress-' + width);
    }
    checks.push('Synthetic dashboard scan history with timestamps, visible paths and keyboard focus');
  }
  const reviewPage = await context.newPage();
  reviewPage.setDefaultTimeout(10000);
  reviewPage.on("pageerror", error => errors.push(error.message));
  await verifyProposal(reviewPage, origin, output);
  await reviewPage.close();
  checks.push("Synthetic owner review, scope changes and reset without requests");
  const monitorPage = await context.newPage();
  monitorPage.setDefaultTimeout(10000);
  monitorPage.on('pageerror', error => errors.push(error.message));
  await verifyHistory(monitorPage, origin, output);
  await monitorPage.close();
  checks.push('Monitor chart refresh, cached reopen, empty results and keyboard retry without another scan');
  assert.deepEqual(errors, [], 'Browser page errors');
  await writeFile(`${output}/checks.json`, JSON.stringify({ checks, pageErrors: errors, synthetic: true }, null, 2));
  console.log(JSON.stringify({ passed: checks, pageErrors: errors, screenshots: output }));
} catch (error) {
  if (page) await screenshot('failure').catch(() => {});
  await writeFile(`${output}/failure.txt`, `${error.stack}\n${serverLog}`);
  throw error;
} finally {
  await browser?.close();
  server.kill('SIGTERM');
}
