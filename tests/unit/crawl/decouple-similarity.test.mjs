import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createRecordPairs } from '../../../src/server/crawl/record-pairs.js';
import { createGates } from '../../../src/server/crawl/gates.js';
import { createEngine } from '../../../src/server/crawl/engine.js';

describe('crawl / similarity 全面解耦 (decoupleSimilarity: true)', () => {
  it('record-pairs: 抓取批量准入不调用 pairs.cover 或 pairs.similarity，onCoverReady 为空操作', async () => {
    let coverCalls = 0;
    let similarityCalls = 0;
    const submitted = [];
    const checked = [];
    const processed = [];

    const repository = {
      recordPageFact() {},
      hasSuccessfulPairReceipt() { return false; },
      appendTaskEvent() { throw new Error('解耦模式下不应写入 kind=pair 事件'); },
      listPairReceiptsAwaitingCover() {
        throw new Error('解耦模式下 onCoverReady 不应查询等待封面的回执');
      },
      workArtistId() { return 10; },
    };

    const gates = {
      submitCandidate(args) { submitted.push(args); },
      recordChecked(args) { checked.push(args); },
    };

    const admission = {
      admitSourceRecord(record) {
        if (record.sourcePid === 'old-1') return { workId: 101, result: 'revisited' };
        return { workId: Number(record.sourcePid.replace('new-', '')) + 200, result: 'new' };
      },
    };

    const pairs = {
      async cover() { coverCalls += 1; return { ok: true, pending: false }; },
      async similarity() { similarityCalls += 1; return { ok: true, pendingWorks: [] }; },
    };

    const { processRecord, onCoverReady } = createRecordPairs({
      repository,
      gates,
      admission,
      pairs,
      clock: () => 1000,
      publishing: { settle() {} },
      decoupleSimilarity: true,
    });

    const task = { id: 1, round_id: 2, artist_id: 10 };
    const records = [
      { source: 'D', sourcePid: 'old-1', resolution: '1000x1000' },
      { source: 'D', sourcePid: 'new-1', resolution: '1200x800' },
      { source: 'D', sourcePid: 'new-2', resolution: '1600x900' },
    ];

    const completed = await processRecord.batch({
      task,
      records,
      start: 0,
      initialSite: false,
      onProcessed(index, record) {
        processed.push({ index, sourcePid: record.sourcePid });
      },
    });

    assert.equal(completed, true);
    assert.equal(coverCalls, 0, '解耦模式下抓取阶段不得触发封面下载');
    assert.equal(similarityCalls, 0, '解耦模式下抓取阶段不得触发相似度检索');
    assert.equal(checked.length, 1, '已存在的 revisited 作品应直接记为 checked');
    assert.equal(checked[0].workId, 101);
    assert.equal(submitted.length, 2, '新作品应正常登记为 candidate');
    assert.deepEqual(submitted.map((s) => s.workId), [201, 202]);
    assert.equal(processed.length, 3, '所有记录应按原序推进 onProcessed 游标');

    await onCoverReady({ workId: 201, artistId: 10 });
  });

  it('gates: applySimilarity 在解耦模式下不等待 similarityOk 直接释放 gate_pending，且仍保护未抓完的新站', () => {
    const releasedBatches = [];
    const progressArtists = [];
    const newSiteEvents = [];
    let verifyCalled = false;

    const pendingRows = [
      { id: 1, work_id: 201, artist_id: 10, source: 'D', initial_site: 0, release_state: 'gate_pending' },
      { id: 2, work_id: 202, artist_id: 10, source: 'Y', initial_site: 1, release_state: 'gate_pending' },
      { id: 3, work_id: 203, artist_id: 20, source: 'G', initial_site: 1, release_state: 'gate_pending' },
    ];

    const repository = {
      listWorksByState() { return pendingRows; },
      countPendingWorks() { return 1; },
      listLatestPairReceipts() {
        throw new Error('解耦模式下 applySimilarity 不应依赖 pair 回执');
      },
      listPendingNewSiteWorks(artistId) {
        if (artistId === 10) return [{ id: 2, work_id: 202, artist_id: 10, source: 'Y', initial_site: 1, release_state: 'gate_pending' }];
        if (artistId === 20) return [{ id: 3, work_id: 203, artist_id: 20, source: 'G', initial_site: 1, release_state: 'gate_pending' }];
        return [];
      },
      listIncompleteNewSiteSources() {
        // 画师 20 的新站 G 尚未抓完，画师 10 的新站 Y 已抓完
        return [{ artist_id: 20, source: 'G' }];
      },
      transaction(fn) { fn(); },
      releaseWorks(ids, state) { releasedBatches.push({ ids, state }); },
    };

    const gates = createGates({
      repository,
      clock: () => 2000,
      onArtistProgress(artistId) { progressArtists.push(artistId); },
      onNewSiteReleased(event) { newSiteEvents.push(event); },
      verifyNewSiteWorks() { verifyCalled = true; return new Set([202]); },
      decoupleSimilarity: true,
    });

    const result = gates.applySimilarity(5);
    assert.equal(verifyCalled, false, '解耦模式下不得调用 verifyNewSiteWorks 阻塞释放');
    assert.deepEqual(result.released, [1, 2], '普通作品(1)和已抓完的新站作品(2)应立即释放，未抓完的新站(3)继续保留');
    assert.deepEqual(releasedBatches, [{ ids: [1, 2], state: 'released' }]);
    assert.deepEqual(progressArtists, [10]);
    assert.equal(newSiteEvents.length, 1);
    assert.deepEqual(newSiteEvents[0].artistIds, [10]);
  });

  it('engine: 解耦模式下 runTasks 的 gate recovery 不调用 pairs.cover / pairs.similarity', async () => {
    let pairCalls = 0;
    const engine = createEngine({
      repository: {
        listActiveRounds: () => [],
        listPublishableRounds: () => [],
        listGatePendingGroups: () => [{ roundId: 1, artistId: 10, taskId: 99 }],
        getTask: () => ({ id: 99, round_id: 1, artist_id: 10 }),
        listGatePendingRecoveryPage: () => ({
          items: [{ workId: 500, source: 'D', sourcePid: 'p500', resolution: '100x100', pageKey: null }],
          lastId: 500,
          more: false,
        }),
        claimNextTask: () => null,
        listQueuedTasks: () => [],
        listTasksByStatus: () => [],
        countTasksByStatus: () => ({ queued: 0, running: 0, yielding: 0 }),
      },
      rounds: { closeIfIdle() {} },
      scheduler: {
        prioritizeArtists: (rows) => rows,
        reclaimStaleRunning: () => ({ tasks: [], rescans: [] }),
        claimNext: () => null,
      },
      gates: {
        applySimilarity: () => ({ released: [], pending: 0 }),
        markScanComplete() {},
      },
      admission: { admitSourceRecord: () => ({ workId: 1, result: 'new' }) },
      fetchRecords: async () => [],
      authorization: async () => null,
      pixivCapacity: () => 1,
      siteCapacity: () => 1,
      accountsOf: () => [],
      pairs: {
        cover: async () => { pairCalls += 1; return { ok: true, pending: false }; },
        similarity: async () => { pairCalls += 1; return { ok: true, pendingWorks: [] }; },
      },
      decoupleSimilarity: true,
    });

    await engine.runTasks();
    assert.equal(pairCalls, 0, '解耦模式下恢复阶段不得触发封面或相似度调用');
  });

  it('main.js 组合根已开启 decoupleSimilarity: true', () => {
    const mainSource = fs.readFileSync(new URL('../../../src/server/main.js', import.meta.url), 'utf8');
    assert.match(mainSource, /decoupleSimilarity\s*:\s*true/, '生产组合根 main.js 必须开启 decoupleSimilarity: true');
  });
});
