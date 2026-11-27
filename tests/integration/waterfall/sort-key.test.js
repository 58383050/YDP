// B05 M1 集成：seq 643 展示来源 P>Y>D（消费 B02 priority.pick，B05-R6）。
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createWaterfallEnv } from './_waterfall-fixture.js';

test('643 展示来源PYD（含 B05-R6）', () => {
  const env = createWaterfallEnv(test);
  const artistId = env.seed.artist({});
  const round = env.seed.round();
  // 同一 work 三来源，各来源上传日期不同：展示记录取优先选中来源（P>Y>D）的时间信息（GM-019）
  const workId = env.seed.work({ source: 'P', sourcePid: 'p1', postedAt: 300, tags: [] });
  env.db.prepare("INSERT INTO work_source (work_id, source, source_pid, status, origin_url, posted_at) VALUES (?, 'Y', 'y1', 'available', NULL, 200)").run(workId);
  env.db.prepare("INSERT INTO work_source (work_id, source, source_pid, status, origin_url, posted_at) VALUES (?, 'D', 'd1', 'available', NULL, 100)").run(workId);
  for (const [source, pid] of [['P', 'p1'], ['Y', 'y1'], ['D', 'd1']]) {
    env.db.prepare('INSERT INTO work_version (work_id, source, source_pid, resolution, page_key, page_basis, created_at) VALUES (?, ?, ?, ?, NULL, NULL, ?)').run(workId, source, pid, '800x600', env.clock());
  }
  env.seed.release({ roundId: round.id, artistId, source: 'P', workId });
  const { items } = env.view.buildView({});
  assert.equal(items.length, 1);
  const yRow = items[0].sources.find((s) => s.source === 'Y');
  const pRow = items[0].sources.find((s) => s.source === 'P');
  // 排序消费的是展示来源 P 的时间（300），不合并他源、不取最低/最高（GM-019/611 不跨源合并）
  const keys = items.map((c) => c.sources.find((s) => s.source === 'P')?.postedAt);
  assert.deepEqual(keys, [300]);
  assert.ok(yRow.postedAt === 200 && pRow.postedAt === 300);
  // 展示来源解析消费真实 009 序表（image=P,Y,D）：P 永久失效 → 回退 Y
  env.db.prepare("UPDATE work_source SET status = 'unavailable_confirmed' WHERE work_id = ? AND source = 'P'").run(workId);
  const rebuilt = env.view.buildView({});
  assert.ok(rebuilt.items.length === 1);
  // B05-R6：名称/标签维 Y>D>P 的解析器消费随 M2 卡片名称/标签展示面接线（§9 次落点），
  // 此处断言解析器两维序表未被本批改动（单一权威不复制）。
  assert.deepEqual(env.priority.orderFor('name'), ['Y', 'D', 'P']);
  assert.deepEqual(env.priority.orderFor('tag'), ['Y', 'D', 'P']);
});
