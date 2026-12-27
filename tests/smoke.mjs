// Opens the app in a phone-sized browser and walks through the main features. Run: npm test
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { chromium } from 'playwright';
import { serve } from './serve.mjs';

const server = await serve(0);
const url = `http://127.0.0.1:${server.address().port}/`;
const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH || undefined,
  args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'],
});
const context = await browser.newContext({ viewport: { width: 400, height: 820 }, acceptDownloads: true });
const page = await context.newPage();
const problems = [];
page.on('pageerror', (e) => problems.push(e.message));
page.on('response', (r) => r.status() >= 400 && problems.push(`${r.status()} ${r.url()}`));
page.on('request', (r) => {
  if (/^https?:/.test(r.url()) && !r.url().startsWith(url)) problems.push(`outside request: ${r.url()}`);
});
const design = () => page.evaluate(() => JSON.parse(localStorage.getItem('kitchen-planner-1')));
const step = async (name, fn) => {
  await fn();
  console.log('ok  ' + name);
};

try {
  await page.goto(url);
  await page.waitForFunction(
    () => document.querySelector('#stage canvas') && !document.querySelector('#save').disabled,
  );

  await step('answers about an appliance change the plan', async () => {
    await page.click('[data-x=quest]');
    await page.click('[data-x=qst][data-y=own]');
    await page.fill('#n-w', '70');
    await page.fill('[data-x="q.px"]', '5 200 000');
    await page.click('[data-x=next]');
    await page.click('#sx');
    const fridge = (await design()).items.find((i) => i.type === 'fridge');
    assert.equal(fridge.w, 70);
  });

  await step('a customised drawer unit is added', async () => {
    await page.click('[data-cat=drawers]');
    await page.click('[data-var="1"]');
    await page.click('[data-for=n-dr][data-step="1"]');
    await page.click('[data-act=addn]');
    assert.equal((await design()).items.at(-1).dr, 4);
  });

  await step('a mark is added', async () => {
    await page.click('#t-marks');
    await page.click('[data-x=addmk][data-y=water]');
    assert.equal((await design()).marks.length, 1);
  });

  await step('prices accept sums and percentages', async () => {
    await page.click('#t-price');
    await page.locator('[data-x^="px."]').nth(1).fill('2*450000+30 000');
    await page.fill('[data-x="ln.r.2"]', '10');
    assert.equal((await page.locator('[data-lt="2"]').innerText()).replace(/\D/g, ''), '613000');
  });

  await step('a design is saved and opened again after a reload', async () => {
    await page.click('#save');
    await page.fill('[data-x=dn]', 'Idea 1');
    await page.click('[data-x=save]');
    await page.locator('.des', { hasText: 'Idea 1' }).waitFor();
    await page.reload();
    await page.click('#t-units');
    await page.locator('[data-pick]').first().click();
    await page.click('[data-act=del]');
    const fewer = (await design()).items.length;
    await page.click('#save');
    await page.locator('[data-x=open]').click();
    assert.equal((await design()).items.length, fewer + 1);
  });

  await step('a design file can be downloaded and opened', async () => {
    await page.click('#save');
    const [file] = await Promise.all([page.waitForEvent('download'), page.click('[data-x=exp]')]);
    assert.equal(file.suggestedFilename(), 'Idea 1.json');
    const path = await file.path();
    const count = JSON.parse(await readFile(path, 'utf8')).design.items.length;
    await page.click('#sx');
    await page.click('#t-check');
    await page.click('[data-act=reset]');
    assert.notEqual((await design()).items.length, count);
    await page.click('#save');
    const [chooser] = await Promise.all([page.waitForEvent('filechooser'), page.click('[data-x=imp]')]);
    await chooser.setFiles(path);
    await page.waitForFunction((n) => JSON.parse(localStorage.getItem('kitchen-planner-1')).items.length === n, count);
  });

  await step('every 3D view and the plan open', async () => {
    for (const v of ['cook', 'sink', 'fridge', 'live', 'top', 'walk']) {
      await page.click('#vm');
      await page.click(`[data-v3=${v}]`);
      await page.waitForTimeout(300);
    }
    await page.click('#v2');
    assert.ok(await page.locator('#plan polygon').count());
  });

  await step('the app opens without internet', async () => {
    await page.evaluate(() => navigator.serviceWorker.ready);
    await page.reload();
    await page.waitForFunction(() => navigator.serviceWorker.controller);
    server.closeAllConnections();
    await new Promise((r) => server.close(r));
    await page.reload();
    await page.waitForSelector('#stage canvas');
    assert.ok(await page.locator('[data-cat]').count());
  });

  assert.deepEqual(problems, []);
  if (process.env.SHOT) await page.screenshot({ path: process.env.SHOT });
  console.log('All checks passed');
} finally {
  await browser.close();
  server.close();
}
