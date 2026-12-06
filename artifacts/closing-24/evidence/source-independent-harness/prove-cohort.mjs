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
import { migrate, openDatabase } from '../../../../src/server/db.js';
import { createCoverCache } from '../../../../src/server/cover/cache.js';
import { parseFileWork } from '../../../../src/server/library/naming.js';
import { basename } from 'node:path';
import { folderOf, startUpstream } from './prove-upstream.mjs';

const [stage, input, run] = process.argv.slice(2);
assert.ok(['single', 'full'].includes(stage));
const output = resolve(run);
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
const ownersByWork = new Map();
for (const { artist, works } of requested) {
  for (const { source, sourcePid } of works) {
    const key = `${source}:${sourcePid}`;
    const owners = ownersByWork.get(key) ?? new Set();
    owners.add(artist);
    ownersByWork.set(key, owners);
  }
}
const samples = (works, source) => [...new Set(works.filter((w) => w.source === source).map((w) => w.sourcePid))]
  .sort().slice(0, 2);
const mixed = requested.find(({ works }) => ['P', 'Y'].every((source) => {
  const ids = samples(works, source);
  return ids.length === 2 && ids.every((id) => ownersByWork.get(`${source}:${id}`).size === 1);
}));
assert.ok(mixed);
const ambiguousWork = stage === 'full' ? samples(mixed.works, 'P')[0] : undefined;
const cohort = stage === 'single'
  ? [{ artist: mixed.artist, works: ['P', 'Y'].flatMap((source) =>
    samples(mixed.works, source).map((sourcePid) => ({ source, sourcePid }))) }]
  : requested;
const root = mkdtempSync(join(output, stage + '-'));
console.log('ISOLATED_ROOT', root);
const library = join(root, 'library');
const data = join(root, 'data');
mkdirSync(data);
cpSync(resolve('src'), join(root, 'src'), { recursive: true });
symlinkSync(resolve('node_modules'), join(root, 'node_modules'), 'junction');
mkdirSync(join(root, 'dist'));
symlinkSync(web, join(root, 'dist', 'web'), 'junction');
const dbFile = join(data, 'r275.db');
const upstream = await startUpstream(cohort, library, stage, { ambiguousWork });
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
    await page.screenshot({ path: join(screenshots, `${stage}-01-artist.png`) });
    await artist.click();
    await page.getByTestId('panel-close').click();
    await expect(panel).toBeHidden();
    const card = page.getByTestId(`waterfall-item-${workId}`);
    await expect(card).toBeVisible({ timeout: 30000 });
    const cover = card.getByTestId('card-cover');
    await expect.poll(() => cover.evaluate((image) => image.naturalWidth), { timeout: 20000 }).toBeGreaterThan(0);
    await page.screenshot({ path: join(screenshots, `${stage}-02-cover.png`) });
    await cover.click();
    await expect(page.getByTestId('preview-dialog')).toBeVisible();
    const preview = page.getByTestId('preview-image');
    await expect(preview).toBeVisible({ timeout: 20000 });
    await expect.poll(() => preview.evaluate((image) => image.naturalWidth), { timeout: 20000 }).toBeGreaterThan(0);
    await page.screenshot({ path: join(screenshots, `${stage}-03-preview.png`) });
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
  seed.prepare("INSERT INTO platform_account (platform,account_uid,platform_username,created_at) VALUES ('P','990000000','loopback',0)").run();
  seed.close();
  child = fork(join(root, 'src/server/main.js'), [], {
    cwd: root, execArgv: ['--import', pathToFileURL(join(here, 'prove-isolation.mjs')).href],
    env: {
      Path: process.env.Path, SystemRoot: process.env.SystemRoot,
      TEMP: output, TMP: output, R275_DATA_DIR: data, R275_LIBRARY_ROOT: library,
      R275_PORT: '0', R275_PLATFORM_BASE_URL: upstream.origin, CLOSING24_FIXTURE_ORIGIN: upstream.origin,
      ...(stage === 'single' ? { CLOSING24_RETRY: '1' } : {}),
    },
    silent: true,
  });
  stopped = once(child, 'exit');
  let log = '';
  let observedBeforeRetry = false;
  for (const stream of [child.stdout, child.stderr]) stream.on('data', (chunk) => {
    appendFileSync(appLog, chunk);
    log += chunk;
    if (stage === 'single' && !observedBeforeRetry && log.includes('COHORT_RETRY_P')) {
      observedBeforeRetry = true;
      const snapshot = new DatabaseSync(dbFile, { readOnly: true });
      try {
        const bindings = snapshot.prepare('SELECT platform FROM account ORDER BY id').all();
        assert.deepEqual(bindings.map(({ platform }) => platform), ['Y']);
        assert.equal(snapshot.prepare('SELECT COUNT(*) AS total FROM artist_fetch_scope').get().total, 1);
        assert.equal(snapshot.prepare('SELECT COUNT(*) AS total FROM crawl_task').get().total, 1);
      } finally {
        snapshot.close();
      }
      upstream.restorePixiv();
    }
  });
  const [base] = await Promise.race([
    once(child, 'message'), stopped.then(([code]) => { throw new Error(`App exited: ${code}`); }),
  ]);
  db = new DatabaseSync(dbFile, { readOnly: true });
  {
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
    const accountRows = db.prepare('SELECT * FROM account ORDER BY id').all();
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

    const localFiles = db.prepare('SELECT rel_path FROM local_file WHERE artist_id = ? AND present = 1 ORDER BY id');
    let protectedSources = 0;
    let multiPlatform = 0;
    for (const { artist, works } of cohort) {
      const { id, status } = byFolder.get(folderOf(artist));
      const parsed = localFiles.all(id).map(({ rel_path }) => parseFileWork(basename(rel_path))).filter(Boolean);
      const expected = [];
      const sources = new Set(works.map((w) => w.source));
      for (const source of sources) {
        const ids = [...new Set(parsed.filter((w) => w.source === source).map((w) => w.sourcePid))].slice(0, 2);
        assert.equal(ids.length, samples(works, source).length, `sample size for ${artist}/${source}`);
        assert.ok(ids.every((pid) => upstream.detailRequests.has(`${source}:${pid}`)));
        if (ids.some((pid) => ownersByWork.get(`${source}:${pid}`).size > 1 || (source === 'P' && pid === ambiguousWork))) {
          protectedSources++;
          const pending = (options.get(id) ?? []).filter((row) => row.platform === source);
          assert.ok(pending.length > 0, `no candidate for protected source ${artist}/${source}`);
          if (source === 'P' && ids.includes(ambiguousWork)) {
            assert.deepEqual(pending.map(({ account_uid }) => account_uid).sort(), [String(artist), '990000001']);
          }
        } else {
          expected.push(source);
        }
      }
      const found = (owners.get(id) ?? []).map(({ platform, account_uid, binding_origin }) => {
        assert.equal(account_uid, String(artist));
        assert.equal(binding_origin, 'auto');
        return platform;
      });
      assert.deepEqual(found.sort(), expected.sort(), `bound platforms for ${artist}`);
      assert.equal(status, expected.length ? 'confirmed' : 'pending_identity');
      if (expected.length > 1) multiPlatform++;
    }
    if (stage === 'full') {
      assert.ok(protectedSources > 0 && multiPlatform > 0);
      const mixedArtist = byFolder.get(folderOf(mixed.artist));
      assert.ok(owners.get(mixedArtist.id).some(({ platform }) => platform === 'Y'));
    } else {
      assert.equal(upstream.retryingWorks.size, 2);
      assert.equal(multiPlatform, 1);
      assert.deepEqual(accountRows.map(({ platform }) => platform), ['Y', 'P']);
      assert.match(log, /COHORT_RETRY_P/);
    }
    const tasks = () => db.prepare('SELECT * FROM crawl_task').all();
    await waitFor('catalog and crawl completion', () => {
      const all = tasks();
      const done = new Set(all.filter(({ status }) => status === 'done').map(({ artist_id }) => artist_id));
      return [...owners.keys()].every((id) => done.has(id));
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
      noParsed: noParsed.length, autoBound: owners.size, accounts: accountRows.length, multiPlatform, protectedSources,
      taskStatus: counters(tasks(), (row) => row.status),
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
    if (stage === 'single') {
      const yResults = results.filter(({ source }) => source === 'Y');
      assert.equal(yResults.length, 6);
      assert.ok(yResults.every((r) => r.fetched && r.cached === r.allowed && r.published === r.allowed));
      for (const r of yResults) {
        const response = await fetch(`${base}api/cover/${r.workId}`);
        assert.equal(response.status, r.visible ? 200 : 404, `${r.kind}: published cover route`);
        await response.arrayBuffer();
      }
      const browserSample = yResults.find((r) => r.allowed && r.visible && r.cached);
      assert.ok(browserSample, 'No published static fixture cover');
      const label = folderOf(browserSample.artist);
      const browser = await browserProof(base, byFolder.get(label).id, browserSample.workId, label);
      console.log('BROWSER', JSON.stringify(browser));
      writeFileSync(proof, JSON.stringify({ candidate, inputSha: sha(manifest) }), { flag: 'wx' });
    }
    console.log(`COHORT_${stage.toUpperCase()}: PASS`);
  }
} finally {
  db?.close();
  if (child && child.exitCode === null) child.kill();
  await stopped;
  await upstream.close();
}
