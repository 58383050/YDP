// B05 M5 整改 r45（二审 r18 R18-01／R18-02）：页对键只有一处格式，店侧不自建第二份；
// 失败行经唯一生产读面 listPairFacts 读回（含 reason），店侧不公开无生产读者的读面。
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { migrate } from '../../../src/server/db.js';
import { canonicalPairKey } from '../../../src/server/similarity/pairing.js';
import { createSimilarityStores } from '../../../src/server/similarity/repository.js';

const PAIR_STORE = new URL('../../../src/server/similarity/pair-store.js', import.meta.url);

function flat(text) {
  return text.replace(/\s+/g, ' ');
}

test('683 页对键单一实现：pair-store 不另拼一份键，读写都经 normalizePair', () => {
  const source = flat(fs.readFileSync(PAIR_STORE, 'utf8'));

  assert.equal(/function pairKeyOf\b/.test(source), false, 'pair-store 不得再有第二份 pairKeyOf');
  assert.equal(
    source.includes("'|'"),
    false,
    'pair-store 不得在 SQL 里自拼页对键（出现分隔符字面量即第二份格式）',
  );
  assert.equal(
    /normalizePair\([^)]*\)\s*\?\?/.test(source),
    false,
    '不得用 ?? 兜底 normalizePair 的 null（同页对），否则过滤成不可达分支',
  );
  assert.match(
    source,
    /import \{[^}]*normalizePair[^}]*\} from '\.\/pairing\.js'/,
    '定序必须复用 pairing 的唯一导出',
  );
  assert.equal(typeof canonicalPairKey, 'function', 'canonicalPairKey 必须可从 pairing 取得');
});

test('683 无序页对同键：反向写入正向命中，同键只留一份事实', () => {
  const db = new DatabaseSync(':memory:');
  migrate(db);
  const stores = createSimilarityStores(db, { clock: () => 1000 });
  const forward = { workId: 1, pageKey: null, peerWorkId: 2, peerPageKey: null };
  const backward = { workId: 2, pageKey: null, peerWorkId: 1, peerPageKey: null };

  stores.pairs.savePairFact({
    artistId: 7, roundId: 40, pairOrigin: 'new', pairResult: 'match', pairState: 'completed', ...forward,
  });
  assert.equal(stores.pairs.getCompletedPairFact(backward)?.pairResult, 'match', '反向页对必须命中同一行');
  stores.pairs.savePairFact({
    artistId: 7, roundId: 40, pairOrigin: 'new', pairResult: 'match', pairState: 'completed', ...backward,
  });
  assert.equal(stores.pairs.listPairFacts(40).length, 1, '同键只留一份事实');
  assert.equal(canonicalPairKey(forward), canonicalPairKey(backward));
});

test('683 店侧不公开无生产读者的失败读面：listPairFailures 不作为店侧键存在', () => {
  const db = new DatabaseSync(':memory:');
  migrate(db);
  const stores = createSimilarityStores(db, { clock: () => 1000 });

  assert.equal(
    Object.hasOwn(stores.pairs, 'listPairFailures'),
    false,
    '无生产调用方的读面不得作为店侧公开键对外提供（生产消费路径归 @B04，见 receipts「M5 缺口」）',
  );
});
