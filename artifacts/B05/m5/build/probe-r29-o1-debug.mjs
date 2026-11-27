// O-1 删除自检探针：同一套生产装配（similarity-session ＋ stream-wiring）驱动改前/改后两份 main.js
// 各自的 syncSelection 判定原文（不手抄表达式，逐版从文件抽取求值）。
import fs from 'node:fs';
import { createSimilaritySession } from '../../../../src/web/waterfall/similarity-session.js';
import { createStreamHandlers } from '../../../../src/web/shell/stream-wiring.js';
import { selectedArtistIdsOf } from '../../../../src/web/waterfall/similarity-model.js';

function extract(file) {
  const source = fs.readFileSync(file, 'utf8');
  const block = source.slice(source.indexOf('function syncSelection'), source.indexOf('// R2-B06/N-04'));
  const expression = /const changed\s*=\s*([\s\S]*?);\s*\n/.exec(block)?.[1];
  if (!expression) throw new Error(`无法抽取判定：${file}`);
  const usesKnown = expression.includes('selectionKnown');
  const fn = usesKnown
    ? new Function('selectionKnown', 'next', 'selection', `return (${expression});`)
    : new Function('next', 'selection', `return (${expression});`);
  return (known, next, selection) => (usesKnown ? fn(known, next, selection) : fn(next, selection));
}

const panelOf = (ids) => ({ artists: ids.map((artistId) => ({ type: 'artist', artistId, selected: true })) });

function run(evaluate, mode) {
  const cursorInit = mode === 'no-cursor' ? null : '0';
  const store = new Map(cursorInit == null ? [] : [['similarity_cursor_1', cursorInit]]);
  const sinceReads = [];
  const roundReads = [];
  const notified = [];
  let selection = [];
  let selectionKnown = false;
  let subscriber = null;
  let signals = 0;
  const session = createSimilaritySession({
    fetchRound: async (artistId, roundId) => {
      roundReads.push([artistId, roundId]);
      return { artistId, roundId, status: 'completed', completedSeq: 1, reordered: false };
    },
    fetchSince: async (artistId, after) => {
      sinceReads.push([artistId, after]);
      if (after == null) return { rounds: [], nextCompletedSeq: 1 };
      return after < 1
        ? { rounds: [{ roundId: 11, artistId, completedSeq: 1 }], nextCompletedSeq: 1 }
        : { rounds: [], nextCompletedSeq: 1 };
    },
    storage: { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, v) },
    selectedArtists: () => selection,
    subscribeSelectionChanged: (cb) => {
      subscriber = () => { signals += 1; return cb(); };
    },
    notify: (fact) => notified.push(fact),
  });
  session.subscribeApplied(() => true);
  const handlers = createStreamHandlers({
    session,
    refresh: () => {},
    bumpReviewRevision: () => {},
    bumpCrawlRevision: () => {},
  });
  async function syncSelection(panel) {
    const next = selectedArtistIdsOf(panel);
    const changed = evaluate(selectionKnown, next, selection);
    selection = next;
    selectionKnown = true;
    if (changed) await subscriber?.();
  }
  if (mode === 'known-real') {
    return (async () => {
      await syncSelection(panelOf([1]));
      session.start();
      await session.flush();
      await session.flush();
      return snap();
    })();
  }
  session.start();
  return (async () => {
    await session.flush();
    await handlers.open();
    if (mode === 'empty') await syncSelection(panelOf([]));
    await syncSelection(panelOf([1]));
    console.log('AFTER-AWAIT', mode, JSON.stringify(sinceReads));
    await new Promise((r) => setImmediate(r));
    console.log('AFTER-TICK', mode, JSON.stringify(sinceReads));
    return snap();
  })();

  function snap() {
    return {
      since: sinceReads,
      roundReads,
      notified: notified.map((f) => f.roundId ?? null),
      cursor: store.get('similarity_cursor_1') ?? null,
      signals,
    };
  }
}

const versions = {
  before: extract('artifacts/B05/m5/build/main.js.before-r26a'),
  after: extract('src/web/main.js'),
};
const out = {};
for (const mode of ['cold', 'no-cursor', 'known-real', 'empty']) {
  const before = await run(versions.before, mode);
  const after = await run(versions.after, mode);
  const externalEqual = JSON.stringify({ ...before, signals: 0 }) === JSON.stringify({ ...after, signals: 0 });
  out[mode] = { externalEqual, signals: [before.signals, after.signals] };
  console.log(`O1 ${JSON.stringify({ mode, externalEqual, signals: [before.signals, after.signals], before, after })}`);
}
const equal = Object.values(out).every((r) => r.externalEqual);
console.log('SUMMARY', JSON.stringify({ externalEqualAll: equal, signals: Object.fromEntries(Object.entries(out).map(([k, v]) => [k, v.signals])) }));

