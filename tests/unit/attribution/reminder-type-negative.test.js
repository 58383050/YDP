// seq 63 负向核验（G-CAND-69）：无「跨来源已关联同作品但内容疑似不同」的独立只读风险提醒——
// 提醒类型枚举 0 命中（KINDS 不含该类，且全仓无创建该类事项的代码路径）。
// 相似簇/源记录/多版本差异处理仍存在但承载在 B05/B06（不代验，方案 §6 行 63）。
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { KINDS } from '../../../src/server/attribution/review.js';

const REMINDER_CLASS = 'cross_source_suspect';

test('63 提醒类型枚举 0 命中：KINDS 不含 cross_source_suspect 类', () => {
  assert.equal(KINDS.includes(REMINDER_CLASS), false);
  assert.equal(KINDS.filter((k) => k.includes('suspect')).length, 0);
  // 双 0 命中的第二半：该子集无任何别名变体进入枚举
  for (const kind of KINDS) assert.equal(kind === REMINDER_CLASS, false);
});

test('63 全仓无创建该类事项的代码路径：src/ 静态扫描 0 命中；测试面仅负向断言引用', () => {
  const ROOT = fileURLToPath(new URL('../../..', import.meta.url));
  const scan = (dir, skip) => {
    const hits = [];
    const walk = (d) => {
      for (const e of fs.readdirSync(d, { withFileTypes: true })) {
        if (['node_modules', 'dist', '.git', '.data'].includes(e.name)) continue;
        const full = path.join(d, e.name);
        if (e.isDirectory()) walk(full);
        else if (/\.(js|mjs|sql|vue|json)$/.test(e.name) && !skip(full) && fs.readFileSync(full, 'utf8').includes(REMINDER_CLASS)) {
          hits.push(path.relative(ROOT, full));
        }
      }
    };
    walk(dir);
    return hits;
  };
  // 产品代码零出现（提醒类型不存在＝无创建路径；KINDS 权威内容另由第一用例对枚举断言）
  assert.deepEqual(scan(path.join(ROOT, 'src'), () => false), []);
  // 测试面只允许负向断言文件引用（review.test.js 以 invalid_kind 探针证明清单外被拒）
  const testHits = scan(path.join(ROOT, 'tests'), () => false);
  for (const hit of testHits) {
    assert.ok(
      hit.endsWith('reminder-type-negative.test.js') || hit.endsWith('review.test.js'),
      `${hit} 不得引用不存在的提醒类`,
    );
  }
});
