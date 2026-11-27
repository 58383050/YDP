// 736（一审 r13 §2.5 I4）：同一业务事实（这张卡当前的本地文件是哪份）
// 在有内容键与无内容键两条路径上必须给出同一判定；不允许一条路径看 present、
// 另一条按首行取。
import crypto from 'node:crypto';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import test from 'node:test';
import assert from 'node:assert/strict';
import { createWaterfallEnv } from '../waterfall/_waterfall-fixture.js';

const V1 = Buffer.from('version-1-bytes');
const V2 = Buffer.from('version-2-bytes');
const K1 = crypto.createHash('md5').update(V1).digest('hex');
const K2 = crypto.createHash('md5').update(V2).digest('hex');
const OLD = 'A/910 p0 A.jpg';
const LIVE = 'A/910 p0 A-1.jpg';

function seed(t, { withKeys }) {
  const env = createWaterfallEnv(t);
  const artistId = env.seed.artist({});
  const round = env.seed.round();
  const workId = env.seed.work({ source: 'P', sourcePid: '910', postedAt: 300, pages: 1 });
  env.seed.release({ roundId: round.id, artistId, source: 'P', workId });
  // 首条版本行由 seed 写入（无键）；有键形态再追加两条历史/当前版本行，当前＝最后一条。
  const versionIds = (withKeys ? [K1, K2] : [null, null]).map((key) =>
    env.db
      .prepare(
        'INSERT INTO work_version (work_id, source, source_pid, resolution, content_key, page_key, page_basis, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
      )
      .run(workId, 'P', '910', '1200x800', key, 'p0', 'pages_response', env.clock()).lastInsertRowid,
  );
  env.libraryRepo.upsertFile({
    artistId,
    relPath: OLD,
    present: 0,
    owned: 1,
    contentKey: withKeys ? K1 : null,
    versionId: versionIds[0],
  });
  env.libraryRepo.upsertFile({
    artistId,
    relPath: LIVE,
    present: 1,
    owned: 1,
    contentKey: withKeys ? K2 : null,
    versionId: versionIds[1],
  });
  mkdirSync(join(env.dir, 'A'), { recursive: true });
  writeFileSync(join(env.dir, LIVE), V2);
  return { env, artistId, workId };
}

function selectionOf({ env, artistId, workId }) {
  const card = env.repository.cardsOf(artistId).find((entry) => entry.workId === workId);
  return {
    state: card.downloadState,
    present: card.present,
    relPathIsLive: card.relPath === LIVE,
    previewIsLive: env.repository.previewFacts(workId, 'p0').relPath === LIVE,
    revealIsLive: env.repository.revealTarget(workId, 'p0').relPath === LIVE,
  };
}

test('736 有键与无键两条路径对当前本地文件给出同一判定', (t) => {
  const keyed = selectionOf(seed(t, { withKeys: true }));
  const keyless = selectionOf(seed(t, { withKeys: false }));
  const expected = { state: 'downloaded', present: 1, relPathIsLive: true, previewIsLive: true, revealIsLive: true };
  assert.deepEqual(keyed, expected);
  assert.deepEqual(keyless, expected);
});

