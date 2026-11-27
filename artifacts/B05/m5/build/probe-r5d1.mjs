// B05 M5 整改 r5d1 探针：相似读面两条端点的 503（改前）与 200（改后）。
//   node probe-r5d1.mjs          改后：真实起 node src/server/main.js，两条端点应 200
//   node probe-r5d1.mjs --before 改前：main.js 从未把读面传进瀑布流域，domain.similarity 恒 null；
//                                 这里用同一 createWaterfallRoutes 复现该读面状态，HTTP 层真实，应 503
// 可重复运行：每次用新的临时数据目录与随机端口，跑完杀进程、删临时目录。
import { spawn } from 'node:child_process';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import net from 'node:net';
import http from 'node:http';
import { openDatabase, migrate } from '../../../../src/server/db.js';
import { createWaterfallRoutes } from '../../../../src/server/waterfall/routes.js';
import { createReveal } from '../../../../src/server/waterfall/reveal.js';

const projectRoot = path.resolve(import.meta.dirname, '../../../..');
const before = process.argv.includes('--before');
const expected = before ? 503 : 200;

function freePort() {
  return new Promise((resolve, reject) => {
    const srv = net.createServer();
    srv.once('error', reject);
    srv.listen(0, '127.0.0.1', () => {
      const { port } = srv.address();
      srv.close(() => resolve(port));
    });
  });
}

async function waitForListen(child, timeoutMs) {
  let buf = '';
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error(`server did not listen in ${timeoutMs}ms\n${buf}`)), timeoutMs);
    child.stdout.setEncoding('utf8');
    child.stdout.on('data', (chunk) => {
      buf += chunk;
      process.stdout.write(`[server] ${chunk}`);
      if (buf.includes('R275 访问地址')) {
        clearTimeout(timer);
        resolve();
      }
    });
    child.stderr.setEncoding('utf8');
    child.stderr.on('data', (chunk) => {
      buf += chunk;
      process.stdout.write(`[server:err] ${chunk}`);
    });
    child.once('exit', (code) => {
      clearTimeout(timer);
      reject(new Error(`server exited early code=${code}\n${buf}`));
    });
  });
}

// 端点 200 需要「该画师有一轮已完成相似轮」：用仓内迁移建表后插一条完成轮，
// 再起真实进程——不改产品代码、不绕过 HTTP 面。
function seedCompletedRound(dbFile) {
  const db = openDatabase(dbFile);
  migrate(db);
  db.prepare(
    "INSERT INTO similarity_round (artist_id, status, related_round_id, created_at, completed_at, completed_seq, reordered) VALUES (1, 'completed', NULL, ?, ?, 1, 0)",
  ).run(Date.now(), Date.now());
  const row = db.prepare('SELECT id, artist_id, status, completed_seq FROM similarity_round').get();
  db.close();
  return row;
}

// 改前：读面恒为 null（旧装配的真实读面状态），路由据此 503。
async function runBefore(libraryRoot) {
  const routes = createWaterfallRoutes({
    domain: { similarity: null },
    reveal: createReveal({ libraryRoot: () => libraryRoot }),
  });
  const server = http.createServer((req, res) => {
    const url = new URL(req.url, 'http://127.0.0.1');
    const route = routes.find((r) => r.method === req.method && r.path === url.pathname);
    try {
      if (!route) throw Object.assign(new Error('not_found'), { status: 404 });
      const payload = route.handler({ query: url.searchParams, body: null });
      res.writeHead(200, { 'content-type': 'application/json' });
      res.end(JSON.stringify(payload));
    } catch (err) {
      res.writeHead(err.status ?? 500, { 'content-type': 'application/json' });
      res.end(JSON.stringify({ error: err.message }));
    }
  });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  return { server, base: `http://127.0.0.1:${server.address().port}` };
}

async function probe(base, url) {
  const res = await fetch(`${base}${url}`);
  const body = await res.text();
  console.log(`\nGET ${url} -> ${res.status} ${res.statusText}`);
  console.log(`body: ${body.length > 400 ? `${body.slice(0, 400)}…` : body}`);
  return { status: res.status, body };
}

const dataDir = await mkdtemp(path.join(tmpdir(), 'r275-r5d1-'));
const libraryRoot = path.join(dataDir, 'library');
let child = null;
let local = null;
let base;

if (before) {
  const started = await runBefore(libraryRoot);
  local = started.server;
  base = started.base;
  console.log(`mode=before  in-process http on ${base}  dataDir=${dataDir}`);
} else {
  const port = await freePort();
  console.log(`seeded completed round: ${JSON.stringify(seedCompletedRound(path.join(dataDir, 'r275.db')))}`);
  const env = {
    ...process.env,
    R275_PORT: String(port),
    R275_DATA_DIR: dataDir,
    R275_LIBRARY_ROOT: libraryRoot,
    R275_CREDENTIAL_KEY: 'r5d1-probe-key-0123456789abcdef',
  };
  console.log(`mode=after  spawn: node src/server/main.js  port=${port}  dataDir=${dataDir}`);
  child = spawn(process.execPath, ['src/server/main.js'], { cwd: projectRoot, env, stdio: ['ignore', 'pipe', 'pipe'] });
  base = `http://127.0.0.1:${port}`;
}

let failures = 0;
try {
  if (child) await waitForListen(child, 30000);
  const round = await probe(base, '/api/waterfall/similarity/round?artistId=1');
  const rounds = await probe(base, '/api/waterfall/similarity/rounds?artistId=1&afterCompletedSeq=0');
  for (const [name, r] of [['round', round], ['rounds', rounds]]) {
    if (r.status !== expected) {
      failures += 1;
      console.log(`FAIL ${name}: expected ${expected}, got ${r.status}`);
    }
  }
} catch (err) {
  failures += 1;
  console.error(`probe error: ${err.message}`);
} finally {
  if (child) {
    child.kill();
    await new Promise((resolve) => child.once('exit', resolve));
  }
  if (local) await new Promise((resolve) => local.close(resolve));
  await rm(dataDir, { recursive: true, force: true });
}

console.log(`\nPROBE RESULT (${before ? 'before' : 'after'}): ${failures === 0 ? 'PASS' : `FAIL(${failures})`}`);
process.exit(failures === 0 ? 0 : 1);
