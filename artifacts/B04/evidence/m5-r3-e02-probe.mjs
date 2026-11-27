// E02 反例探针：真内存库 + 真成果路由（HTTP）+ 真画师侧栏读模型。
// 反例来源：二审 r1 E02。画师1 显示名 Actual、合法别名 小明、账号显示名 星空猫；画师2 显示名 小明。
// 期望：拼音派生只对真实中文显示名生效 → xiaoming/xm 只命中画师2；xingkongmao/xkm 不命中任何人。
import http from 'node:http';
import { openDatabase, migrate } from 'file:///D:/program%20files/tools/codeg-YDP/src/server/db.js';
import { createHandler } from 'file:///D:/program%20files/tools/codeg-YDP/src/server/http.js';
import { createCrawlRepository } from 'file:///D:/program%20files/tools/codeg-YDP/src/server/crawl/repository.js';
import { createVersions } from 'file:///D:/program%20files/tools/codeg-YDP/src/server/platform/works/versions.js';
import { createResultsServices } from 'file:///D:/program%20files/tools/codeg-YDP/src/server/crawl/results-routes.js';
import { createIdentityRepository } from 'file:///D:/program%20files/tools/codeg-YDP/src/server/identity/repository.js';
import { listArtistPanel } from 'file:///D:/program%20files/tools/codeg-YDP/src/server/artist-panel/query.js';

const NOW = 1700000000000;
const db = openDatabase(':memory:');
migrate(db);
const repository = createCrawlRepository(db);
const identity = createIdentityRepository(db);
const listVersions = createVersions(db).listByWork;
const routes = createResultsServices({ db, repository, listVersions, identity });

const addArtist = (id, name) => {
  db.prepare("INSERT INTO artist (id, status) VALUES (?, 'confirmed')").run(id);
  db.prepare("INSERT INTO artist_name (artist_id, name, kind) VALUES (?, ?, 'current')").run(id, name);
};
addArtist(1, 'Actual');
addArtist(2, '小明');
identity.addName({ artistId: 1, name: '小明', kind: 'alias' });
identity.addAccount({ artistId: 1, platform: 'Y', accountUid: 'uid-actual', displayName: '星空猫' });

const round = repository.createRound({ batchId: 'b-e02', kind: 'incremental', startedAt: NOW - 1000 });
for (const artistId of [1, 2]) {
  repository.recordParticipation({ batchId: 'b-e02', artistId, source: 'Y', at: NOW - 500 });
  repository.recordWork({ roundId: round.id, source: 'Y', workId: 100 + artistId, artistId, releaseState: 'released', now: NOW - 900 });
}

const server = http.createServer(createHandler({ routes, staticRoot: null }));
await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
const base = `http://127.0.0.1:${server.address().port}`;

const idsOf = async (q) => {
  const res = await fetch(`${base}/api/dashboard/results?q=${encodeURIComponent(q)}`);
  const body = await res.json();
  return body.groups.map((g) => g.artistId);
};
const panelIds = (q) => listArtistPanel(identity, { q }).artists.map((a) => a.artistId);

const cases = [
  ['results', 'xiaoming', [2], await idsOf('xiaoming')],
  ['results', 'xm', [2], await idsOf('xm')],
  ['results', 'xingkongmao', [], await idsOf('xingkongmao')],
  ['results', 'xkm', [], await idsOf('xkm')],
  ['artist-panel', 'xingkongmao', [], panelIds('xingkongmao')],
  ['artist-panel', 'xkm', [], panelIds('xkm')],
];
let bad = 0;
for (const [surface, q, expected, actual] of cases) {
  const ok = JSON.stringify(expected) === JSON.stringify(actual);
  if (!ok) bad += 1;
  console.log(`surface=${surface} q=${q} expected=${JSON.stringify(expected)} actual=${JSON.stringify(actual)} ${ok ? 'OK' : 'FAIL'}`);
}
console.log(`cases=${cases.length} fail=${bad}`);
server.close();
db.close();
process.exit(bad === 0 ? 0 : 1);
