// B04 M6 r3 / E03（SR-B02）：261-09/261-10 真实失败阶段分类的可运行断言。
// 三类失败真实注入生产执行链（取数 / 封面获取 / 指定 repository 写），断言持久化
// detail.type 各落 crawl/cover/save，且时间线经唯一映射 failureLabel 取到三条互异标签。
// 不用测试手工赋 type 冒充生产分派；本批无原图下载路径，断言 failureLabel('original') 为未知。
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { setupCrawl, createTestEngine, yRecord } from '../../unit/crawl/_crawl-fixture.js';
import { failureLabel, TASK_UNKNOWN } from '../../../src/web/dashboard/labels.js';

const fail = async () => { throw new Error('injected_failure'); };

// R4-B01 / 二审 r4 同一手法：真库 TEMP TRIGGER 拒绝 work 插入 → 准入事务内
// INSERT work/work_source/work_version 真实保存失败（非测试手工赋 type、非 reason 字符串伪造）。
const DENY_WORK = `
  CREATE TEMP TRIGGER deny_work BEFORE INSERT ON work
  BEGIN SELECT RAISE(FAIL,'work_write_rejected'); END
`;

// 注入一类真实阶段失败，返回该任务第一条失败事件持久化的 detail.type。
async function persistedTypeOf(injectedStage) {
  const crawl = setupCrawl(null);
  crawl.queue.submit(1);
  const engine = createTestEngine(crawl, {
    accountsOf: () => [{ platform: 'Y', accountUid: 'u1', firstFullDone: 1 }],
    // crawl 阶段：拉取记录失败
    fetchRecords: injectedStage === 'crawl' ? fail : async () => [yRecord(8001)],
    pairs: {
      findRecord: () => null,
      // cover 阶段：封面获取失败
      cover: injectedStage === 'cover' ? fail : async () => ({ ok: true }),
      similarity: async () => ({ ok: true }),
    },
  });
  if (injectedStage === 'save') {
    // save 阶段：指定 repository 写（逐对回执 appendTaskEvent，kind='pair'）失败；
    // 失败事件 kind='failure' 不受影响，确保唯一写者 failRetryable 仍能落库。
    const orig = crawl.repository.appendTaskEvent.bind(crawl.repository);
    crawl.repository.appendTaskEvent = (ev) => {
      if (ev.kind === 'pair') throw new Error('injected_failure');
      return orig(ev);
    };
  }
  await engine.enqueueRescan();
  const task = crawl.db.prepare('SELECT * FROM crawl_task ORDER BY id LIMIT 1').get();
  const events = crawl.repository.listTaskEvents(task.id).filter((e) => e.kind === 'failure');
  assert.equal(events[0].detail.source, 'Y', '330/342 真实账号执行失败须保留来源');
  const type = events[0]?.detail?.type ?? null;
  crawl.db.close();
  return type;
}

// R4-B01 场景：真库跑完整执行链，返回全部 failure 事件的 {reason,type,label} 与队列残留。
// trigger=true：TEMP TRIGGER 拒 work 插入，制造准入事务真实保存失败；
// unexpected=true：让位判定（atBoundary，调度决策、非确定落库写点）注入无阶段「意外」错误。
async function admissionScenario(t, { trigger = false, unexpected = false } = {}) {
  const crawl = setupCrawl(t);
  if (trigger) crawl.db.exec(DENY_WORK);
  if (unexpected) crawl.scheduler.atBoundary = () => { throw new Error('unexpected_at_boundary'); };
  crawl.queue.submit(1);
  let result = 'fulfilled';
  try {
    await createTestEngine(crawl, {
      accountsOf: () => [{ platform: 'Y', accountUid: 'u1', firstFullDone: 1 }],
      fetchRecords: async () => [yRecord(901)],
    }).enqueueRescan();
  } catch (err) {
    result = String(err);
  }
  const events = crawl.db
    .prepare("SELECT detail_json FROM crawl_task_event WHERE kind = 'failure' ORDER BY id")
    .all()
    .map((r) => JSON.parse(r.detail_json))
    .map((d) => ({ reason: d.reason, type: d.type ?? null, label: failureLabel(d.type ?? null) }));
  const running = crawl.db
    .prepare("SELECT COUNT(*) n FROM rescan_queue WHERE status = 'running'")
    .get().n;
  return { result, events, running };
}

test('261-09/261-10 真实失败阶段分类：取数/封面/落库三类注入各落 crawl/cover/save，时间线三标签互不相同', async () => {
  const typeCrawl = await persistedTypeOf('crawl');
  const typeCover = await persistedTypeOf('cover');
  const typeSave = await persistedTypeOf('save');
  assert.deepEqual(
    [typeCrawl, typeCover, typeSave],
    ['crawl', 'cover', 'save'],
    '261-09/10：真实失败阶段各落自身类型（不全落 crawl）；类型只经唯一写者 scheduler.failRetryable 落库',
  );
  const labels = [typeCrawl, typeCover, typeSave].map(failureLabel);
  assert.deepEqual(
    labels,
    ['抓取收录失败', '封面下载失败', '写盘/保存失败'],
    '261-09/10：三类时间线标签各显自身真实类型，不混报、不冒充封面失败',
  );
  assert.equal(new Set(labels).size, 3, '261-10：三类失败标签互斥，三者互不相同');
  assert.equal(
    failureLabel('original'),
    TASK_UNKNOWN,
    "261-10：本批无原图下载执行路径，不得保留 original 标签（未知＝未实现，不冒充已实现）",
  );
});

test('261-09/261-10 分类只由代码位置/阶段决定：真实无阶段异常不被 reason 字符串猜成 crawl/cover/save', async (t) => {
  const crawl = setupCrawl(t);
  crawl.scheduler.atBoundary = () => { throw new Error('cover_timeout_fake_save_crawl'); };
  crawl.queue.submit(1);
  await createTestEngine(crawl, {
    accountsOf: () => [{ platform: 'Y', accountUid: 'u1', firstFullDone: 1 }],
    fetchRecords: async () => [yRecord(902)],
  }).enqueueRescan();
  const events = persistedFailures(crawl);
  assert.ok(events.length > 0);
  assert.ok(events.every((e) => e.type === null), '即便 reason 含阶段关键词也不得猜类型');
  assert.ok(events.every((e) => e.label === TASK_UNKNOWN));
});

test('261-10 / R4-B01 准入事务真实保存失败：TEMP TRIGGER 拒绝 work 插入仍落 save / 写盘保存失败，不丢类型', async (t) => {
  const { result, events, running } = await admissionScenario(t, { trigger: true });
  assert.equal(result, 'fulfilled', 'entry 级失败隔离：保存失败异常不逃逸 executeTask/编排');
  assert.ok(events.length > 0, '须产生失败事件（真实保存失败被唯一写者落账）');
  assert.ok(events.every((e) => e.reason === 'work_write_rejected'), '失败来自准入事务真实 work 写入被拒（非注入面伪造）');
  assert.ok(
    events.every((e) => e.type === 'save'),
    '261-10：准入事务内本地数据写盘/保存失败按真实类型 save 落库，不得落成 type:null',
  );
  assert.ok(
    events.every((e) => e.label === '写盘/保存失败'),
    '时间线经唯一映射 failureLabel 取到「写盘/保存失败」，不得为「未知」',
  );
  assert.equal(running, 0, 'entry 级失败隔离：无 running 残留');
});

test('261-10 / R4-B01 负向：无阶段意外错误仍诚实落 null / 未知，不硬塞 save', async (t) => {
  const { result, events, running } = await admissionScenario(t, { unexpected: true });
  assert.equal(result, 'fulfilled', '意外错误不逃逸 executeTask');
  assert.ok(events.length > 0, '意外错误仍按单写者落失败事件');
  assert.ok(
    events.every((e) => e.type === null),
    '意外/无阶段错误保持 null，不得被无差别包成 save',
  );
  assert.ok(events.every((e) => e.label === TASK_UNKNOWN), '时间线标签「未知」，不冒充已实现类型');
  assert.equal(running, 0, 'entry 级失败隔离：无 running 残留');
});

// ── R5-B01（二审 r5 E03）：任务执行链其他「确定保存写点」失败须落 type='save' ──
// 9 个真实 SQLite 拒写场景由 TEMP TRIGGER 制造（非注入面伪造 reason）。前 7 个走
// enqueueRescan() 完整重扫链；yield/tier 走手工插队场景 + executeTask()。settlement
// 后续重扫可成功，故只断言「≥1 条且每条 save」，不写死条数，也不放宽既有断言。
const SAVE_WRITE_TRIGGERS = [
  ['round_running', "BEFORE UPDATE OF status ON crawl_round WHEN NEW.status='running'"],
  ['task_done', "BEFORE UPDATE OF status ON crawl_task WHEN NEW.status='done'"],
  ['round_settling', "BEFORE UPDATE OF status ON crawl_round WHEN NEW.status='settling'"],
  ['round_closed', "BEFORE UPDATE OF status ON crawl_round WHEN NEW.status='closed'"],
  ['release', "BEFORE UPDATE OF release_state ON crawl_work WHEN NEW.release_state='released'"],
  ['settlement', "BEFORE UPDATE OF settlement ON crawl_work WHEN NEW.settlement='settled'"],
  ['snapshot', 'BEFORE INSERT ON crawl_round_stat'],
];

function persistedFailures(crawl) {
  return crawl.db
    .prepare("SELECT detail_json FROM crawl_task_event WHERE kind = 'failure' ORDER BY id")
    .all()
    .map((r) => JSON.parse(r.detail_json))
    .map((d) => ({ reason: d.reason, type: d.type ?? null, label: failureLabel(d.type ?? null) }));
}

function assertPersistedSave(events, label) {
  assert.ok(events.length >= 1, `${label}：确定保存写点失败须落 failure 事件（不得 events:[]）`);
  assert.ok(
    events.every((e) => e.type === 'save'),
    `${label}：每条失败事件 type==='save'，不得落成 type:null／「未知」`,
  );
  assert.ok(
    events.every((e) => e.label === '写盘/保存失败'),
    `${label}：时间线经唯一映射 failureLabel 取「写盘/保存失败」，不得为「未知」`,
  );
}

for (const [name, triggerEvent] of SAVE_WRITE_TRIGGERS) {
  test(`R5-B01 save 阶段记录：${name} 拒写`, async () => {
    const crawl = setupCrawl(null);
    crawl.queue.submit(1);
    crawl.db.exec(
      `CREATE TEMP TRIGGER deny ${triggerEvent} BEGIN SELECT RAISE(FAIL,'${name}_rejected'); END`,
    );
    let result = 'fulfilled';
    try {
      await createTestEngine(crawl, {
        accountsOf: () => [{ platform: 'Y', accountUid: 'u1', firstFullDone: 1 }],
        fetchRecords: async () => [yRecord(901)],
      }).enqueueRescan();
    } catch (err) {
      result = String(err);
    }
    assert.equal(result, 'fulfilled', `${name}：enqueueRescan() 返回而不抛错`);
    assertPersistedSave(persistedFailures(crawl), name);
    crawl.db.close();
  });
}

for (const point of ['yield', 'tier']) {
  test(`R5-B01 save 阶段记录：${point} 拒写`, async () => {
    let selected = false;
    const crawl = setupCrawl(null, { isSelected: (id) => id === 2 && selected });
    const round = crawl.rounds.openRescanRound();
    const low = crawl.scheduler.ensureTask({ roundId: round.id, artistId: 1, scope: 'full_history' }).task;
    crawl.scheduler.ensureTask({ roundId: round.id, artistId: 2, scope: 'full_history' });
    crawl.repository.updateTask(low.id, { status: 'running' });
    if (point === 'yield') crawl.repository.updateTask(2, { tier: 1 });
    selected = true;
    crawl.db.exec(
      point === 'yield'
        ? "CREATE TEMP TRIGGER deny BEFORE UPDATE OF status ON crawl_task WHEN NEW.status='yielding' BEGIN SELECT RAISE(FAIL,'yield_rejected'); END"
        : "CREATE TEMP TRIGGER deny BEFORE UPDATE OF tier ON crawl_task WHEN NEW.tier<>OLD.tier BEGIN SELECT RAISE(FAIL,'tier_rejected'); END",
    );
    let result = 'fulfilled';
    try {
      await createTestEngine(crawl, {
        accountsOf: () => [{ platform: 'Y', accountUid: 'u1', firstFullDone: 1 }],
        fetchRecords: async () => [yRecord(901)],
      }).executeTask(crawl.repository.getTask(low.id));
    } catch (err) {
      result = String(err);
    }
    assert.equal(result, 'fulfilled', `${point}：executeTask() 返回而不抛错`);
    assertPersistedSave(persistedFailures(crawl), point);
    crawl.db.close();
  });
}
