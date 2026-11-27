// 756/755（二审 r6 §2「共灭」）：补回与来源日期是独立事实，不由卡片本地文件仓储出料；
// 移走本地文件选择问题后二者仍成立（各自模块），移走各自问题则各自输出一起失效。
import test from 'node:test';
import assert from 'node:assert/strict';
import { createWaterfallEnv } from '../../integration/waterfall/_waterfall-fixture.js';

test('756 补回与来源日期独立出料：无任何本地文件也成立', (t) => {
  const env = createWaterfallEnv(t);
  const artistId = env.seed.artist({});
  const releasedRound = env.crawlRepo.createRound({ batchId: 'rescan', kind: 'full-rescan', startedAt: 2000 });
  const workId = env.seed.work({ source: 'Y', sourcePid: '7', postedAt: 50 });
  const earlier = env.crawlRepo.createRound({ batchId: 'earlier', kind: 'incremental', startedAt: 1000 });
  const task = env.crawlRepo.createTask({ roundId: earlier.id, artistId, tier: 1, scope: 'incremental', now: 1000 });
  env.crawlRepo.recordWork({ roundId: earlier.id, source: 'Y', workId, artistId, releaseState: 'candidate', now: 1000 });
  assert.ok(task.id > 0);
  env.seed.release({ roundId: releasedRound.id, artistId, source: 'Y', workId });

  assert.equal(env.repository.recoveryOf, undefined, '补回不得由卡片仓储出料');
  assert.equal(env.repository.postedAtOf, undefined, '来源日期不得由卡片仓储出料');
  assert.equal(env.domain.recovery, undefined, '生产域返回面不得携带仅测试消费的补回面');
  assert.equal(env.recovery.recoveryOf(workId), true, '补回不依赖本地文件选择');
  assert.equal(env.domain.postedAt.postedAtOf(workId), 50, '来源日期不依赖本地文件选择');
});
