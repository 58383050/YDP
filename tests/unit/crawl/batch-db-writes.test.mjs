import test from 'node:test';
import assert from 'node:assert/strict';
import { createRecordPairs } from '../../../src/server/crawl/record-pairs.js';
import { openDatabase, migrate, WRITE_SLICE_BUDGET_MS } from '../../../src/server/db.js';
import { indexStoredCircles } from '../../../src/server/platform/works/metadata.js';
import { createRecordFetcher } from '../../../src/server/platform/works/record-fetcher.js';

test('解耦模式下 processRecord.batch 按批合并 enqueueWrite 事务与进度提交，避免逐条零碎落库', async () => {
  let enqueueCount = 0;
  let asyncAdmitCalls = 0;
  let syncAdmitCalls = 0;
  const pageFacts = [];
  const candidates = [];
  const checked = [];
  const processedCalls = [];

  const repository = {
    enqueueWrite(fn) {
      enqueueCount += 1;
      return Promise.resolve(fn());
    },
    recordPageFact(fact) {
      pageFacts.push(fact);
    },
    hasSuccessfulPairReceipt() {
      throw new Error('decoupleSimilarity 模式下不应查询 pair 回执');
    },
  };
  const gates = {
    submitCandidate(input) {
      candidates.push(input);
    },
    recordChecked(input) {
      checked.push(input);
    },
  };
  const admission = {
    admitSourceRecord() {
      asyncAdmitCalls += 1;
      throw new Error('批量路径不得嵌套调用异步 admitSourceRecord');
    },
    admitSourceRecordSync(record) {
      syncAdmitCalls += 1;
      return {
        workId: Number(record.sourcePid.replace('pid-', '')),
        result: syncAdmitCalls % 10 === 0 ? 'revisited' : 'inserted',
      };
    },
  };

  const { processRecord } = createRecordPairs({
    repository,
    gates,
    admission,
    pairs: {
      cover() { throw new Error('解耦模式不得触发 cover'); },
      similarity() { throw new Error('解耦模式不得触发 similarity'); },
    },
    clock: () => 1700000000000,
    decoupleSimilarity: true,
  });

  const records = Array.from({ length: 130 }, (_, i) => ({
    source: i % 2 === 0 ? 'P' : 'D',
    sourcePid: `pid-${i}`,
    pages: i % 2 === 0 ? [{ resolution: '100x100' }] : undefined,
    resolution: '100x100',
  }));

  const beforeIndices = [];
  const completed = await processRecord.batch({
    task: { id: 1, round_id: 2, artist_id: 3 },
    records,
    start: 0,
    initialSite: true,
    async beforeRecord(r) {
      beforeIndices.push(r);
      return true;
    },
    async onProcessed(index, record, hasNext) {
      processedCalls.push({ index, pid: record.sourcePid, hasNext });
    },
  });

  assert.equal(completed, true);
  assert.equal(asyncAdmitCalls, 0);
  assert.equal(syncAdmitCalls, 130);
  assert.equal(enqueueCount, 3, `130 条记录应合并为 3 次批量事务（64+64+2），实际 ${enqueueCount}`);
  assert.equal(processedCalls.length, 3, `进度提交应合并为 3 次，实际 ${processedCalls.length}`);
  assert.deepEqual(beforeIndices, [0, 64, 128]);
  assert.deepEqual(processedCalls, [
    { index: 63, pid: 'pid-63', hasNext: true },
    { index: 127, pid: 'pid-127', hasNext: true },
    { index: 129, pid: 'pid-129', hasNext: false },
  ]);
  assert.equal(pageFacts.length, 65);
  assert.equal(checked.length, 13);
  assert.equal(candidates.length, 117);
});

test('解耦批量路径在 beforeRecord 要求让出时于批边界停止并返回 false', async () => {
  let enqueueCount = 0;
  let syncAdmitCalls = 0;
  const processedCalls = [];

  const { processRecord } = createRecordPairs({
    repository: {
      enqueueWrite(fn) {
        enqueueCount += 1;
        return Promise.resolve(fn());
      },
      recordPageFact() {},
    },
    gates: {
      submitCandidate() {},
      recordChecked() {},
    },
    admission: {
      admitSourceRecord() {
        throw new Error('不应走单条异步路径');
      },
      admitSourceRecordSync(record) {
        syncAdmitCalls += 1;
        return { workId: Number(record.sourcePid.replace('pid-', '')), result: 'inserted' };
      },
    },
    pairs: {},
    clock: () => 1700000000000,
    decoupleSimilarity: true,
  });

  const records = Array.from({ length: 130 }, (_, i) => ({
    source: 'D',
    sourcePid: `pid-${i}`,
  }));

  const completed = await processRecord.batch({
    task: { id: 1, round_id: 2, artist_id: 3 },
    records,
    start: 0,
    async beforeRecord(r) {
      return r < 64;
    },
    async onProcessed(index, record, hasNext) {
      processedCalls.push({ index, pid: record.sourcePid, hasNext });
    },
  });

  assert.equal(completed, false);
  assert.equal(enqueueCount, 1);
  assert.equal(syncAdmitCalls, 64);
  assert.deepEqual(processedCalls, [
    { index: 63, pid: 'pid-63', hasNext: true },
  ]);
});

test('indexStoredCircles 按批合并事务而非逐行开启 BEGIN IMMEDIATE', () => {
  const db = openDatabase(':memory:');
  try {
    migrate(db);
    const now = 1700000000000;
    const insertWork = db.prepare('INSERT INTO work (id, created_at) VALUES (?, ?)');
    const insertSource = db.prepare('INSERT INTO work_source (work_id, source, source_pid, status) VALUES (?, ?, ?, ?)');
    const insertMeta = db.prepare('INSERT INTO work_meta (work_id, tags_json, meta_source, updated_at) VALUES (?, ?, ?, ?)');
    db.exec('BEGIN IMMEDIATE');
    for (let i = 1; i <= 300; i += 1) {
      insertWork.run(i, now);
      insertSource.run(i, 'D', `d-${i}`, 'available');
      insertMeta.run(i, JSON.stringify({ tags: ['circle_a'], types: { circle_a: 'circle' } }), 'D', now);
    }
    db.exec('COMMIT');

    let beginCount = 0;
    const origExec = db.exec.bind(db);
    db.exec = (sql) => {
      if (typeof sql === 'string' && sql.trim().toUpperCase().startsWith('BEGIN')) {
        beginCount += 1;
      }
      return origExec(sql);
    };

    const tagged = [];
    indexStoredCircles(db, (item) => tagged.push(item.work_id));

    assert.equal(tagged.length, 300);
    assert.ok(beginCount <= 3, `300 行应按批合并为 <=3 次事务，实际开启了 ${beginCount} 次 BEGIN`);
  } finally {
    db.close();
  }
});

test('record-fetcher 对 D/G/TWITTER 等非 P 站点均触发 onCatalogFetched 及时释放端口名额', async () => {
  const fetcher = createRecordFetcher({
    clients: () => ({
      async fetchPosts() {
        return { ok: true, works: [{ sourcePid: '1001' }] };
      },
    }),
  });
  for (const platform of ['D', 'G', 'TWITTER', 'Y']) {
    let called = 0;
    await fetcher.fetchAccountRecords(platform, 'artist_tag', undefined, {
      onCatalogFetched: () => { called += 1; },
    });
    assert.equal(called, 1, `${platform} 拉完目录后必须调用 onCatalogFetched 释放抓取槽位`);
  }
});

test('解耦批量路径支持 onBatchProgress 在同一次 enqueueWrite 事务内原子提交作品与进度', async () => {
  let enqueueCount = 0;
  let inTx = false;
  const committed = [];
  let yielded = 0;

  const { processRecord } = createRecordPairs({
    repository: {
      enqueueWrite(fn) {
        enqueueCount += 1;
        inTx = true;
        try {
          return Promise.resolve(fn());
        } finally {
          inTx = false;
        }
      },
      recordPageFact() {},
    },
    gates: {
      submitCandidate() {},
      recordChecked() {},
    },
    admission: {
      admitSourceRecord() {
        throw new Error('不应走单条异步路径');
      },
      admitSourceRecordSync(record) {
        return { workId: Number(record.sourcePid.replace('pid-', '')), result: 'inserted' };
      },
    },
    pairs: {},
    clock: () => 1700000000000,
    decoupleSimilarity: true,
  });

  const records = Array.from({ length: 130 }, (_, i) => ({
    source: 'D',
    sourcePid: `pid-${i}`,
  }));

  const completed = await processRecord.batch({
    task: { id: 1, round_id: 2, artist_id: 3 },
    records,
    start: 0,
    onBatchProgress(index, record, now) {
      assert.equal(inTx, true, 'onBatchProgress 必须在批量入库同一 enqueueWrite 事务内同步执行');
      committed.push({ index, pid: record.sourcePid, now });
    },
    async onBatchYield() {
      assert.equal(inTx, false, '事件循环让出必须在事务外执行');
      yielded += 1;
    },
    async onProcessed() {
      throw new Error('提供 onBatchProgress 时不应再触发额外 onProcessed 排队写库');
    },
  });

  assert.equal(completed, true);
  assert.equal(enqueueCount, 3);
  assert.equal(yielded, 2, '3 批之间应让出 2 次事件循环（最后一批无需让出）');
  assert.deepEqual(committed, [
    { index: 63, pid: 'pid-63', now: 1700000000000 },
    { index: 127, pid: 'pid-127', now: 1700000000000 },
    { index: 129, pid: 'pid-129', now: 1700000000000 },
  ]);
});

test('db.js 写时间片预算 WRITE_SLICE_BUDGET_MS 放宽至 16ms 避免 64 条批量写被 4ms 切碎干等', () => {
  assert.equal(WRITE_SLICE_BUDGET_MS, 16);
});
