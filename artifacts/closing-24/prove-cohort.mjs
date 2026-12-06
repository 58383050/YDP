import assert from 'node:assert/strict';
import { fork } from 'node:child_process';
import { once } from 'node:events';
import { createHash } from 'node:crypto';
import { appendFileSync, cpSync, mkdirSync, mkdtempSync, readFileSync, symlinkSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { setTimeout as delay } from 'node:timers/promises';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { chromium, expect } from '@playwright/test';
import { migrate, openDatabase } from '../../src/server/db.js';
import { createCoverCache } from '../../src/server/cover/cache.js';
import { setArtistSelection } from '../../src/server/identity/binding.js';
import { createIdentityRepository } from '../../src/server/identity/repository.js';
import { folderOf, startUpstream } from './prove-upstream.mjs';

const [stage, input, run, completedFolder] = process.argv.slice(2);
assert.ok(['single', 'full', 'browser'].includes(stage));
const output = resolve(run);
const browserOnly = stage === 'browser';
if (browserOnly) assert.match(completedFolder, /^full-[a-z0-9]{6}$/i);
const completedRoot = browserOnly ? join(output, completedFolder) : null;
const completed = browserOnly ? JSON.parse(readFileSync(join(completedRoot, 'results.json'), 'utf8')) : null;
const proof = join(output, 'single-pass.json');
const here = dirname(fileURLToPath(import.meta.url));
const web = join(output, 'web');
const sha = (data) => createHash('sha256').update(data).digest('hex');
const manifest = readFileSync(input);
const requested = JSON.parse(manifest);
assert.equal(requested.length, 916);
assert.equal(new Set(requested.map(({ artist }) => artist)).size, 916);
assert.equal(requested.filter(({ works }) => !works.length).length, 35);
assert.equal(requested.reduce((n, { works }) => n + works.length, 0), 24351);
const candidate = process.env.CLOSING24_CANDIDATE;
assert.match(candidate, /^[0-9a-f]{64}$/);
if (stage !== 'single') assert.deepEqual(JSON.parse(readFileSync(proof)), { candidate, inputSha: sha(manifest) });
if (completed) {
  assert.equal(completed.summary.candidate, candidate);
  assert.equal(completed.summary.input, 916);
  assert.equal(completed.summary.taskStatus.done, 881);
  assert.equal(completed.summary.animationsAdmitted, 0);
}
const browserSampleFromSnapshot = completed?.results.find((r) => r.source === 'Y' && r.allowed && r.visible && r.cached);
const cohort = stage === 'single'
  ? [requested.find(({ works }) => works.length >= 2 && works.every(({ source }) => source === 'Y'))]
  : requested;
const root = mkdtempSync(join(output, stage + '-'));
console.log('ISOLATED_ROOT', root);
const library = join(root, 'library');
const data = join(root, 'data');
if (browserOnly) {
  cpSync(join(completedRoot, 'data'), data, { recursive: true });
  cpSync(join(completedRoot, 'library'), library, { recursive: true });
} else {
  mkdirSync(data);
}
cpSync(resolve('src'), join(root, 'src'), { recursive: true });
symlinkSync(resolve('node_modules'), join(root, 'node_modules'), 'junction');
mkdirSync(join(root, 'dist'));
symlinkSync(web, join(root, 'dist', 'web'), 'junction');
const dbFile = join(data, 'r275.db');
const upstream = await startUpstream(cohort, library, stage, { seedLibrary: !browserOnly });
const appLog = join(root, 'app.log');
const counters = (rows, key) => Object.fromEntries(Map.groupBy(rows, key).entries().map(([k, values]) => [k, values.length]));
let child;
let db;
let stopped;

async function waitFor(label, check, limit = 180000) {
  const end = Date.now() + limit;
  while (Date.now() < end) {
    const result = check();
    if (result) return result;
    if (child?.exitCode !== null) throw new Error(`App exited while waiting for ${label}`);
    await delay(250);
  }
  throw new Error(`Timed out waiting for ${label}`);
}

async function browserProof(base, artistId, workId, label) {
  const browser = await chromium.launch({ channel: 'chrome', headless: true });
  const screenshots = join(here, 'prove-it-screenshots');
  mkdirSync(screenshots, { recursive: true });
  const errors = [];
  try {
    const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
    page.on('pageerror', (err) => errors.push(err.message));
    page.on('console', (msg) => { if (msg.type() === 'error') errors.push(msg.text()); });
    await page.goto(base, { waitUntil: 'domcontentloaded' });
    const panel = page.getByTestId('artist-panel');
    if (!await panel.isVisible()) await page.getByTestId('panel-toggle').click();
    const search = panel.getByTestId('panel-search');
    await search.fill(label);
    await search.press('Enter');
    const artist = panel.getByTestId(`artist-name-a${artistId}`);
    await artist.scrollIntoViewIfNeeded({ timeout: 90000 });
    const shotStage = browserOnly ? 'full' : stage;
    await page.screenshot({ path: join(screenshots, `${shotStage}-01-artist.png`) });
    await artist.click();
    await page.getByTestId('panel-close').click();
    await expect(panel).toBeHidden();
    const card = page.getByTestId(`waterfall-item-${workId}`);
    await expect(card).toBeVisible({ timeout: 30000 });
    const cover = card.getByTestId('card-cover');
    await expect.poll(() => cover.evaluate((image) => image.naturalWidth), { timeout: 20000 }).toBeGreaterThan(0);
    await page.screenshot({ path: join(screenshots, `${shotStage}-02-cover.png`) });
    await cover.click();
    await expect(page.getByTestId('preview-dialog')).toBeVisible();
    const preview = page.getByTestId('preview-image');
    await expect(preview).toBeVisible({ timeout: 20000 });
    await expect.poll(() => preview.evaluate((image) => image.naturalWidth), { timeout: 20000 }).toBeGreaterThan(0);
    await page.screenshot({ path: join(screenshots, `${shotStage}-03-preview.png`) });
    assert.deepEqual(errors, []);
    return { browserErrors: errors.length, screenshots: 3 };
  } finally {
    await browser.close();
  }
}

try {
  const seed = openDatabase(dbFile);
  migrate(seed);
  seed.prepare('UPDATE source_adapter SET target_domain = ?').run(upstream.origin);
  if (browserOnly) {
    seed.prepare('UPDATE library_config SET library_root = ?, backup_dir = ?').run(library, join(root, 'library_backup'));
    const label = folderOf(browserSampleFromSnapshot.artist);
    const artist = seed.prepare('SELECT artist_id AS id FROM artist_name WHERE name = ?').get(label);
    setArtistSelection(createIdentityRepository(seed), artist.id, true, true);
  } else {
    seed.prepare("INSERT INTO platform_account (platform,account_uid,platform_username,created_at) VALUES ('P','990000000','loopback',0)").run();
  }
  seed.close();
  child = fork(join(root, 'src/server/main.js'), [], {
    cwd: root, execArgv: ['--import', pathToFileURL(join(here, 'prove-isolation.mjs')).href],
    env: {
      Path: process.env.Path, SystemRoot: process.env.SystemRoot,
      TEMP: output, TMP: output, R275_DATA_DIR: data, R275_LIBRARY_ROOT: library,
      R275_PORT: '0', R275_PLATFORM_BASE_URL: upstream.origin, CLOSING24_FIXTURE_ORIGIN: upstream.origin,
      ...(browserOnly ? { CLOSING24_BROWSER_SNAPSHOT: '1' } : {}),
    },
    silent: true,
  });
  stopped = once(child, 'exit');
  let log = '';
  for (const stream of [child.stdout, child.stderr]) stream.on('data', (chunk) => {
    appendFileSync(appLog, chunk);
    log += chunk;
  });
  const [base] = await Promise.race([
    once(child, 'message'), stopped.then(([code]) => { throw new Error(`App exited: ${code}`); }),
  ]);
  db = new DatabaseSync(dbFile, { readOnly: true });
  if (browserOnly) {
    const sample = browserSampleFromSnapshot;
    const artist = db.prepare('SELECT artist_id AS id FROM artist_name WHERE name = ?').get(folderOf(sample.artist));
    const browser = await browserProof(base, artist.id, sample.workId, folderOf(sample.artist));
    console.log('BROWSER', JSON.stringify(browser));
    console.log('COHORT_BROWSER: PASS');
  } else {
    await waitFor('startup discovery', () => {
      if (log.includes('startup identity discovery failed')) throw new Error('Isolated app startup discovery failed; see app.log');
      return log.includes('COHORT_DISCOVERY_DONE');
    }, 360000);
    // Startup may rename directories. The original synthetic label remains as an alias.
    const artists = db.prepare(`
      SELECT a.id, a.status, n.name AS input_label
      FROM artist a JOIN artist_name n ON n.artist_id = a.id WHERE n.name GLOB 'cohort-[0-9]*'
    `).all();
    const byFolder = new Map(artists.map((row) => [row.input_label, row]));
    assert.equal(artists.length, cohort.length);
    assert.ok(cohort.every(({ artist }) => byFolder.has(folderOf(artist))));
    const candidateRows = db.prepare("SELECT * FROM binding_candidate WHERE status = 'pending' ORDER BY id").all();
    const accountRows = db.prepare('SELECT * FROM account').all();
    const owners = Map.groupBy(accountRows, ({ artist_id }) => artist_id);
    const options = Map.groupBy(candidateRows, ({ artist_id }) => artist_id);
    const noParsed = cohort.filter(({ works }) => !works.length).map(({ artist }) => byFolder.get(folderOf(artist)));
    const processed = cohort.filter(({ works }) => works.length).map(({ artist }) => byFolder.get(folderOf(artist)));
    for (const row of noParsed) {
      assert.equal(row.status, 'pending_identity');
      assert.ok(!owners.has(row.id) && !options.has(row.id));
    }
    console.log('DISCOVERY', JSON.stringify({
      inputs: cohort.length, parsedRecords: upstream.seededRecords, noParsed: noParsed.length,
      processed: processed.length, automatic: owners.size, pendingCandidates: options.size,
      queriedWorkKeys: upstream.detailRequests.size,
    }));

    let confirmed = 0;
    const occupied = new Set(accountRows.map((row) => `${row.platform}:${row.account_uid}`));
    for (const row of processed) {
      if (owners.has(row.id)) continue;
      const choices = (options.get(row.id) ?? []).filter((c) => !occupied.has(`${c.platform}:${c.account_uid}`));
      const choice = choices.find(({ platform }) => platform === 'Y') ?? choices[0];
      assert.ok(choice, `No unclaimed lookup result for ${row.input_label}`);
      const response = await fetch(`${base}api/binding-candidates/${choice.id}/confirm`, { method: 'POST' });
      assert.ok(response.ok, `Binding confirmation HTTP ${response.status}: ${await response.text()}`);
      occupied.add(`${choice.platform}:${choice.account_uid}`);
      confirmed++;
    }
    const tasks = () => db.prepare('SELECT * FROM crawl_task').all();
    await waitFor('catalog and crawl completion', () => {
      const all = tasks();
      const done = new Set(all.filter(({ status }) => status === 'done').map(({ artist_id }) => artist_id));
      return processed.every(({ id }) => done.has(id));
    }, 480000);
    assert.ok(noParsed.every(({ id }) => tasks().every(({ artist_id }) => artist_id !== id)));

    const lookup = db.prepare('SELECT work_id AS id FROM work_source WHERE source = ? AND source_pid = ?');
    const releases = db.prepare('SELECT release_state FROM crawl_work WHERE work_id = ?');
    const cache = createCoverCache({ dataDir: data });
    const ready = new Set([...log.matchAll(/COHORT_COVER_READY (\d+)/g)].map((m) => Number(m[1])));
    const results = [];
    for (const key of upstream.catalogRequests) {
      for (const entry of upstream.catalog.get(key) ?? []) {
        const work = lookup.get(entry.source, entry.id);
        const page = entry.source === 'P' ? 'p0' : null;
        const cached = work && cache.has(work.id, page);
        const state = work ? releases.all(work.id).map(({ release_state }) => release_state) : [];
        const published = work && ready.has(work.id);
        const visible = state.some((item) => ['released', 'partial_released'].includes(item));
        const fetched = upstream.imageRequests.has(`${entry.source}:${entry.id}`);
        results.push({ ...entry, workId: work?.id, cached, published, visible, state, fetched });
      }
    }
    const summary = {
      stage, candidate, input: cohort.length, parsedRecords: upstream.seededRecords, processed: processed.length,
      noParsed: noParsed.length, autoBound: owners.size, confirmed, taskStatus: counters(tasks(), (row) => row.status),
      catalogRequests: upstream.catalogRequests.size, fixtureWorks: results.length,
      byFormatAndResult: counters(results, (r) => `${r.kind}:${r.cached ? 'cached' : r.fetched ? 'rejected' : 'not_fetched'}`),
      animationsAdmitted: results.filter((r) => !r.allowed && (r.cached || r.visible || r.published)).length,
      staticReceipts: results.filter((r) => r.allowed && r.cached && r.published).length,
      visible: results.filter((r) => r.visible).length,
      unexpectedFixturePaths: [...upstream.unexpected], requestCounts: upstream.counts,
      blockedOutbound: (log.match(/COHORT_BLOCKED_OUTBOUND/g) ?? []).length,
    };
    writeFileSync(join(root, 'results.json'), JSON.stringify({ summary, results }, null, 2));
    console.log('RESULTS', JSON.stringify(summary));
    assert.ok(results.length > 0);
    assert.equal(summary.animationsAdmitted, 0);
    const browserSample = results.find((r) => r.allowed && r.visible && r.cached);
    assert.ok(browserSample, 'No published static fixture cover');
    if (stage === 'single') {
      assert.equal(results.length, 6);
      assert.ok(results.every((r) => r.fetched && r.cached === r.allowed && r.published === r.allowed));
      for (const r of results) {
        const response = await fetch(`${base}api/cover/${r.workId}`);
        assert.equal(response.status, r.visible ? 200 : 404, `${r.kind}: published cover route`);
        await response.arrayBuffer();
      }
    }
    const label = folderOf(browserSample.artist);
    const browser = await browserProof(base, byFolder.get(label).id, browserSample.workId, label);
    console.log('BROWSER', JSON.stringify(browser));
    if (stage === 'single') writeFileSync(proof, JSON.stringify({ candidate, inputSha: sha(manifest) }), { flag: 'wx' });
    console.log(`COHORT_${stage.toUpperCase()}: PASS`);
  }
} finally {
  db?.close();
  if (child && child.exitCode === null) child.kill();
  await stopped;
  await upstream.close();
}
