// 736/GM-162/GM-207：无内容键两版并存时，卡片/预览/定位只认当前版本行归属的文件；
// 旧版文件在盘不得充当当前版（r9 §1「K4 无键边界」与 §5 根因）。
import test from 'node:test';
import assert from 'node:assert/strict';
import { createWaterfallEnv } from '../waterfall/_waterfall-fixture.js';

const OLD = '画师甲/910 p0 画师甲.jpg';
const NEW = '画师甲/910 p0 画师甲-1.jpg';

test('736 无内容键换版：旧版归属行不进当前选择，当前版文件才供预览与定位', (t) => {
  const env = createWaterfallEnv(t);
  const artistId = env.seed.artist({});
  const round = env.seed.round();
  const workId = env.seed.work({ source: 'P', sourcePid: '910', postedAt: 300, pages: 1, resolution: '1800x800' });
  env.seed.release({ roundId: round.id, artistId, source: 'P', workId });
  const firstId = env.db.prepare('SELECT id FROM work_version WHERE work_id = ? ORDER BY id LIMIT 1').get(workId).id;
  const secondId = env.db
    .prepare(
      'INSERT INTO work_version (work_id, source, source_pid, resolution, content_key, page_key, page_basis, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
    )
    .run(workId, 'P', '910', '2000x900', null, 'p0', 'pages_response', env.clock()).lastInsertRowid;
  env.seed.localFile({ artistId, relPath: OLD, present: 1, owned: 1, versionId: firstId });

  const card = env.repository.cardsOf(artistId).find((entry) => entry.workId === workId);
  assert.notEqual(card.downloadState, 'downloaded', '旧版在盘不得标成当前版已下载');
  assert.equal(env.repository.previewFacts(workId, 'p0').relPath, null, '预览不得读旧版');
  assert.equal(env.repository.revealTarget(workId, 'p0'), null, '定位不得指向旧版');

  env.seed.localFile({ artistId, relPath: NEW, present: 1, owned: 1, versionId: secondId });
  const current = env.repository.cardsOf(artistId).find((entry) => entry.workId === workId);
  assert.equal(current.downloadState, 'downloaded', '当前版文件在盘即已下载');
  assert.equal(current.relPath, NEW, '卡片路径取当前版行');
  assert.equal(env.repository.previewFacts(workId, 'p0').relPath, NEW, '预览取当前版文件');
  assert.deepEqual(env.repository.revealTarget(workId, 'p0'), { workId, relPath: NEW }, '定位与预览同源');
});
