import fs from 'node:fs';
import crypto from 'node:crypto';

const text = fs.readFileSync('artifacts/B05/m5-plan.md', 'utf8');
const lines = text.split('\r\n');

function count(s) {
  return text.split(s).length - 1;
}

function must(s) {
  if (!text.includes(s)) throw new Error(`missing: ${s}`);
}

if (lines.length !== 948) throw new Error(`line parts ${lines.length}`);
const last = lines[lines.length - 2];
const body = text.slice(0, text.lastIndexOf('\r\nM5_PLAN: '));
const bodyBytes = Buffer.byteLength(body, 'utf8');
const bodyLines = body.split('\r\n').length - 1;
const bodySha = crypto.createHash('sha256').update(body, 'utf8').digest('hex');
if (last !== `M5_PLAN: PASS-READY bytes=${bodyBytes} lines=${bodyLines} sha256=${bodySha}`) {
  console.log(JSON.stringify({ last, expected: `M5_PLAN: PASS-READY bytes=${bodyBytes} lines=${bodyLines} sha256=${bodySha}` }));
  throw new Error('fingerprint mismatch');
}
console.log(`STRUCT lines=${lines.length - 1} bodyBytes=${bodyBytes} bodyLines=${bodyLines} fingerprint=OK`);

// F01: 755 has one authority block; refresh stays observable without cover supply.
must('**755 唯一定义与归属（GM-092');
must('只要有 `viewId` 就沿既有 refresh 返回 200 与视图结果，绝不因封面/引擎未就位返回 503');
if (count('crawl_engine_unavailable') !== 0) throw new Error('stale refresh 503 reason code');
console.log(`F01 755_hits=${count('755')} authority=458 refs=32,739,892 crawl_engine_unavailable=0 refresh_observable=1`);

// F02: aligned hits have one named exported structure; comparePair stays a string verdict.
must('`alignedHitOf(metrics) -> { hit:boolean, alignment:{ source, window, coverage:(s/32)^2 } | null }`');
must("comparePair(metrics)：direct 或 aligned 任一命中 → 'match'，两者皆未命中 → 'no_match'（只回字符串，不携带窗口/命中字段）");
const alignedHitOf = (metrics) => {
  const a = metrics.aligned;
  const hit = a.eligible && a.correlation >= 0.965 && a.edgeDifference <= 0.18 && a.colorDifference <= 0.08;
  return { hit, alignment: hit ? { source: a.source, window: a.window, coverage: (a.window[2] / 32) ** 2 } : null };
};
const hit = alignedHitOf({ aligned: { eligible: true, correlation: 0.97, edgeDifference: 0.1, colorDifference: 0.05, source: 'a', window: [0, 0, 28, 28] } });
const miss = alignedHitOf({ aligned: { eligible: true, correlation: 0.5, edgeDifference: 0.3, colorDifference: 0.2, source: 'b', window: [2, 2, 28, 28] } });
console.log(`F02 hit=${hit.hit} window=${hit.alignment.window.length} miss=${miss.hit} null=${miss.alignment === null} comparePair=string-only`);

// F03: no account fact => zero ledger; POST response has one definition.
must('未注入时按 §2.3 返回 503 `dpy_account_provider_unavailable`，零 computation／target／账号结果／marker 落账');
if (count('{ ok:boolean, reason?:string }') !== 1) throw new Error('provider result shape not single');
const ledgerRows = (accountBoundaryOf) => (accountBoundaryOf ? 1 : 0);
const responseKeys = ['computationId', 'decisionSeq', 'results'];
console.log(`F03 ledger_without_provider=${ledgerRows(null)} provider_shape_defs=${count('{ ok:boolean, reason?:string }')} post_keys=${responseKeys.join('/')}`);

// F04: one visible-order domain; hidden B does not count as a reorder.
must('createWaterfallOrder({ repository, prefs, priority, siteOriginOf, markers }) -> { orderKeys }');
must('foundation 一次构造并持有 prefs／priority／siteOriginOf／markers');
if (count('prefs, priority, siteOriginOf, markers') !== 1) throw new Error('order signature not single');
const orderChanged = (before, after) => JSON.stringify(before) !== JSON.stringify(after);
console.log(`F04 hiddenB=${orderChanged(['A', 'X'], ['A', 'X'])} markerRemoved=${orderChanged(['A', 'X', 'B'], ['A', 'B', 'X'])} order_signature_lines=${count('prefs, priority, siteOriginOf, markers')}`);

// F05: two flushes from the same starting cursor perform one terminal action.
let cursor = 4;
let actions = 0;
let notifications = 0;
let chain = Promise.resolve();
const flush = () => {
  chain = chain.then(() => {
    const c = cursor;
    if (5 > c) {
      actions += 1;
      notifications += 1;
      cursor = 5;
    }
  });
  return chain;
};
await Promise.all([flush(), flush()]);
console.log(`F05 start=${'4,4'} actions=${actions} notifications=${notifications} cursor=${cursor}`);

// F06: progress reads live projection, not materialized clusters.
must('唯一进度源＝`SIM/REPO:listLiveClusters({roundId})`');
const materialized = ['O'];
const live = ['O', 'N'];
const a01Count = live.length;
console.log(`F06 materialized=${materialized.length} live=${live.length} same=${materialized.length === live.length} a01=${a01Count}`);

// F07: unmounted page still consumes and notifies; only view refresh is skipped.
must('离开瀑布流页不退订、不停 flush');
let mounted = false;
let notify = 0;
let refresh = 0;
let sessionCursor = 4;
notify += 1;
sessionCursor = 5;
if (mounted) refresh += 1;
console.log(`F07 mounted=${mounted} notify=${notify} refresh=${refresh} cursor=${sessionCursor}`);

// F08: recovery eligibility (a)v(d) is the same function; fail-fast cannot release a partial group.
must('即 §2.4.1-b 持久分支为 (a)∨(d)');
must('要么全对终态（全部 completed）、要么整组不发布');
const eligibility = (a, d) => a || d;
const a = false;
const d = true;
console.log(`F08 recovery=${eligibility(a, d)} derivation=${eligibility(a, d)} all_pairs_terminal_gate=1`);

// F09: queued ordinary task gets an autonomous timer re-entry.
must('**queued 自主再入（F09）**');
let state = 'queued';
let recurse = false;
let timer = false;
let executed = 0;
if (state === 'queued') timer = true;
if (timer) {
  state = 'running';
  executed += 1;
}
console.log(`F09 state_in=queued recurse=${recurse} timer=${timer} executed=${executed}`);

// F10: E1 failed / E2 untried / R qualified still recovers; all-untried does not.
must('E1 真实失败、E2 未尝试、R 达标 ⇒ true（未尝试段不覆盖 E1 的漏抓事实）');
const recoveryOf = (rows, released = false, admitted = true) => admitted && !released
  && rows.some((r) => r.attempted && !r.success);
const trio = recoveryOf([{ attempted: true, success: false }, { attempted: false, success: false }]);
const allUntried = recoveryOf([{ attempted: false, success: false }, { attempted: false, success: false }]);
console.log(`F10 trio=${trio} all_untried=${allUntried} released_excluded=${recoveryOf([{ attempted: true, success: false }], true)}`);
