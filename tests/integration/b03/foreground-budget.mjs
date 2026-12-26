import { desktopCopy, launch } from './desktop-chain.mjs';
import { execFileSync } from 'node:child_process';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import assert from 'node:assert/strict';

const dir = mkdtempSync(join(tmpdir(), 'r275-interaction-'));
const root = desktopCopy(dir);
console.log({ dir });
execFileSync(process.execPath, ['node_modules/vite/bin/vite.js', 'build'], { cwd: root, stdio: 'ignore' });

async function sample(page) {
  const box = page.getByTestId('artist-select-a1');
  async function toggle(checked) {
    const saved = page.waitForResponse(r => r.url().endsWith('/api/artists/1/selection') && r.ok());
    const ms = await box.evaluate(async (el, checked) => {
      if (el.checked === checked) throw Error('unexpected initial selection');
      const start = performance.now();
      el.click();
      await new Promise(requestAnimationFrame);
      if (el.checked !== checked) throw Error('selection did not change');
      return performance.now() - start;
    }, checked);
    await saved;
    return ms;
  }
  await toggle(false);
  const elapsed = await toggle(true);
  await page.waitForSelector('[data-wf-state="ready"] [data-work-id]');
  return elapsed;
}

const idle = [], loaded = [], startup = [];
async function inspect(page, times) {
  if (!times) return;
  await page.getByTestId('panel-toggle').click();
  await page.getByTestId('artist-select-a1').waitFor();
  await sample(page);
  for (let i = 0; i < 20; i++) idle.push(await sample(page));
  let active = true, count = 0;
  const url = new URL('/api/dashboard/ports', page.url());
  async function pressure() {
    while (active) {
      const response = await fetch(url);
      assert.equal(response.status, 200);
      await response.arrayBuffer();
      count++;
    }
  }
  const workers = Array.from({ length: 4 }, pressure);
  try {
    for (let i = 0; i < 20; i++) loaded.push(await sample(page));
  } finally {
    active = false;
    await Promise.all(workers);
  }
  console.log(JSON.stringify({ idle, loaded, count }));
  assert.ok(count >= 20);
}

for (let i = 0; i < 20; i++) {
  const times = await launch(root, dir, { inspect: i === 19 ? inspect : undefined });
  console.log(JSON.stringify(times));
  startup.push(Math.max(times.cards, times.frame));
}
const p95 = xs => xs.toSorted((a,b) => a-b)[Math.ceil(xs.length * 0.95) - 1];
const result = {
  startupP95: p95(startup),
  maxSelection: Math.max(...idle, ...loaded),
  idleP95: p95(idle),
  loadedP95: p95(loaded),
  growth: p95(loaded) / p95(idle) - 1,
};
console.log(JSON.stringify(result));
assert.ok(result.startupP95 <= 1500 && result.maxSelection <= 50 && result.loadedP95 <= 1.2 * result.idleP95);
