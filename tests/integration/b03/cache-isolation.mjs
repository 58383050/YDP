import assert from 'node:assert/strict';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import sharp from 'sharp';
import { startServer } from '../../helpers/server-contract.mjs';
import { seedReading } from '../library/640-scale-fixture.mjs';

// Standalone timing contract. Run alone, outside parallel correctness suites.
const server = await startServer(null, {
  prefix: 'r275-isolation-',
  env: { R275_PLATFORM_BASE_URL: 'http://127.0.0.1:1' },
  prepare: ({ dataDir }) => seedReading(dataDir),
});
console.log(server.dataDir);
try {
  const image = await sharp({ create: { width: 640, height: 480, channels: 3, background: 'teal' } }).png().toBuffer();
  writeFileSync(join(server.libraryRoot, 'yande.re 1.png'), image);
  const db = server.openDb();
  db.exec(`INSERT INTO local_file(artist_id,rel_path,present,owned,version_id)
    SELECT 1,'yande.re 1.png',1,1,id FROM work_version WHERE work_id=1;
    WITH RECURSIVE ids(n) AS (VALUES(1001) UNION ALL SELECT n+1 FROM ids WHERE n<61000)
      INSERT INTO work(id,created_at) SELECT n,n FROM ids;`);
  db.close();

  async function read(path) {
    const start = performance.now();
    const res = await fetch(server.baseUrl + path);
    const bytes = Buffer.from(await res.arrayBuffer());
    const elapsed = performance.now() - start;
    assert.equal(res.status, 200, path + ' ' + bytes.subarray(0,100));
    if (path.includes('/hd/')) assert.deepEqual(bytes, image);
    else if (path.includes('/cover/')) assert.equal(bytes.toString('ascii',8,12), 'WEBP');
    else assert.ok(JSON.parse(bytes).items.length > 0);
    return elapsed;
  }
  const paths = ['/api/cover/1?variant=thumb&localOnly=1', '/api/preview/hd/1?local=1', '/api/waterfall?strict=lenient'];
  const round = () => Promise.all(paths.map(read));
  for (let i=0; i<10; i++) await round();
  const idle = [], loaded = [];
  for (let i=0; i<60; i++) idle.push(await round());
  const mixed = process.argv.includes('--rescan');
  if (mixed) {
    const folder = join(server.libraryRoot, 'Scan');
    mkdirSync(folder);
    for (let i=0; i<1600; i++) writeFileSync(join(folder, 'yande.re ' + (90000+i) + '.png'), image);
  }
  let running = true;
  const scan = mixed && fetch(server.baseUrl + '/api/library/rescan', { method: 'POST' })
    .then(async res => {
      const body = await res.json();
      assert.equal(res.status, 200, JSON.stringify(body).slice(0, 100));
      assert.equal(body.scan.frozen, false);
      assert.equal(body.scan.updated.length, 1600);
      console.log('rescanned', body.scan.updated.length);
    }).finally(() => { running = false; });
  const backup = fetch(server.baseUrl + '/api/backup/run', { method: 'POST' })
    .then(async res => {
      const body = await res.json();
      assert.equal(res.status, 200, JSON.stringify(body));
      const saved = new DatabaseSync(body.file, { readOnly:true });
      try {
        assert.equal(saved.prepare('SELECT COUNT(*) AS n FROM work').get().n, 60160);
      } finally {
        saved.close();
      }
    }).finally(() => { running = false; });
  try {
    while (running && loaded.length < 60) {
      const sample = await round();
      if (running) loaded.push(sample);
    }
  } finally {
    await Promise.all([backup, scan]);
  }
  console.log(JSON.stringify({ idle, loaded }));
  assert.ok(loaded.length >= 20, 'insufficient overlapping reads');
  const p95 = (rows, col) => rows.map(row => row[col]).sort((a,b) => a-b)[Math.ceil(rows.length*.95)-1];
  const results = paths.map((path,i) => ({
    path, idle: p95(idle,i), loaded: p95(loaded,i), growth: p95(loaded,i)/p95(idle,i)-1,
  }));
  console.log(JSON.stringify(results));
  for (const r of results) assert.ok(r.growth <= .20, r.path);
} finally {
  await server.cleanup();
}
