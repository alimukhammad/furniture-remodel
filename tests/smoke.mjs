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
  await page.waitForSelector('#stage canvas', { state: 'attached' });
  const shot = async (name) => process.env.SHOTS && page.screenshot({ path: `${process.env.SHOTS}/${name}.png` });
  const type = async (values) => {
    for (const [k, v] of Object.entries(values)) await page.fill(`[data-su="${k}"]`, String(v));
  };

  await step('the first page is the demo kitchen', async () => {
    assert.ok(!(await page.isVisible('#setup')));
    assert.equal(await page.locator('[data-pick]').count(), 13);
    assert.ok(await page.isVisible('#own'));
    assert.match(await page.innerText('#tip'), /demo kitchen/);
    await page.waitForTimeout(500);
    await shot('demo');
    await page.click('#own');
    await page.click('#su-cancel');
    assert.ok(await page.isVisible('#own'));
  });

  await step('a unit under the mouse is named', async () => {
    const b = await page.locator('#stage canvas').boundingBox();
    let name = '';
    for (let x = 0.3; x < 0.7 && !name; x += 0.05) {
      await page.mouse.move(b.x + b.width * x, b.y + b.height * 0.5);
      await page.waitForTimeout(250);
      if (await page.isVisible('#hov')) name = await page.innerText('#hov');
    }
    assert.match(name, /\d+ × \d+.* cm/);
    await page.mouse.move(5, 5);
    await page.waitForTimeout(100);
    assert.ok(!(await page.isVisible('#hov')));
  });

  await step('an own room needs its measurements first', async () => {
    await page.click('#own');
    assert.ok(await page.isVisible('#setup'));
    assert.ok(await page.isDisabled('#su-go'));
    await shot('setup-empty');
    await type({ 'v.a': 320, 'v.h': 20, H: 270 });
    assert.match(await page.innerText('#su-msg'), /between 60 and 1500/);
    assert.ok(await page.isDisabled('#su-go'));
    assert.equal(await design(), null);
    // typed values survive a reload
    await page.reload();
    await page.click('#own');
    assert.equal(await page.inputValue('[data-su="v.a"]'), '320');
    await type({ 'v.h': '410,5' });
    await page.click('[data-sc=wr]');
    await shot('setup-filled');
    await page.click('#su-go');
    const d = await design();
    assert.deepEqual([d.room.a, d.room.h, d.room.H, d.room.wr], [320, 410.5, 270, true]);
    assert.equal(d.items.length, 0);
    assert.ok(!(await page.isVisible('#own')));
    await page.click('#undo');
    assert.ok(await page.isVisible('#own'));
    await page.click('#redo');
    assert.equal((await design()).items.length, 0);
    await page.waitForTimeout(900);
    await shot('room-empty');
  });

  await step('units, marks and views fit a simple room', async () => {
    for (const [cat, k] of Object.entries({ base: 1, cook: 0, fridge: 0, wall: 1, sink: 0, tall: 0, seat: 0 })) {
      await page.click(`[data-cat=${cat}]`);
      await page.click(`[data-quick="${k}"]`);
      assert.match(await page.innerText('#tip'), /Drag it/);
    }
    assert.equal(await page.innerText('#t-check'), 'Check');
    await page.click('#t-marks');
    await page.click('[data-x=addmk][data-y=window]');
    assert.equal(await page.locator('[data-x="mk.s"] option').count(), 3);
    for (const v of ['cook', 'sink', 'rw', 'top', 'walk', 'home']) {
      await page.click('#vm');
      await page.click(`[data-v3=${v}]`);
      await page.waitForTimeout(1500);
      await shot('simple-' + v);
    }
    await page.click('#v2');
    await shot('simple-plan');
    await page.click('#v3');
  });

  await step('a stepped room can be started, and undone', async () => {
    const before = (await design()).items.length;
    await page.click('#new');
    await page.click('[data-sc=shape][data-v=step]');
    await type({ 'v.a': 200, 'v.b': 80, 'v.c': 120, 'v.h': 300, H: 260 });
    await page.click('[data-sc=liveSide][data-v=right]');
    await type({ live: 300 });
    await page.click('[data-sc=beam][data-v=yes]');
    assert.ok(await page.isDisabled('#su-go'));
    await type({ beamY: 230, beamW: 40, beamX: 150 });
    await shot('setup-step');
    await page.click('#su-go');
    assert.equal((await design()).items.length, 0);
    await page.waitForTimeout(1200);
    await shot('step');
    await page.click('#undo');
    assert.equal((await design()).items.length, before);
  });

  await step('the demo kitchen can be opened again', async () => {
    await page.click('#new');
    await page.click('[data-sc=example]');
    assert.equal((await design()).items.length, 13);
  });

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
    await page.click('#new');
    await page.click('[data-sc=example]');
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
