// 统计口径纯函数矩阵（seq 197/198/200/205；方案 §8.5「单测以注入序列断言」）。
// 反例矩阵：计数只来自作品/页身份事实——游标差值/调用次数/命中数/文件数不进任何计数
// （源码枚举 0 命中 ＋ 行为断言双承载）。
// seq 199（本轮联网取得有效详情）缺抓取侧「本轮取得」事实载体，判未实现欠账，去向 @B05/B06；
// 本文件不承载该口径的纯函数或用例（见 m2-report.md §2 / m2-remediation-r5.md）。
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { checkedStat, retainedCount } from '../../../src/server/crawl/counters.js';
import { classifyPidPages } from '../../../src/server/crawl/settlement.js';

const COUNTERS_SRC = fileURLToPath(new URL('../../../src/server/crawl/counters.js', import.meta.url));
const SETTLEMENT_SRC = fileURLToPath(new URL('../../../src/server/crawl/settlement.js', import.meta.url));

function page(state, page = 'p0') {
  return { page, state };
}

test('197 Y 来源实际检查作品数按本轮不同 Y 作品 ID 去重：同 ID 重试/恢复/再次遇到只计 1', () => {
  const { count, reliable } = checkedStat({
    ids: [101, 101, 102, 101, 102, 103],
    batchReliable: true,
  });
  assert.equal(count, 3, '重复 ID 序列去重后计 3 个不同作品');
  assert.equal(reliable, true);
});

test('197 跨重启续跑同批次不混计；不可靠识别或跨轮归并证据不足时标未知（不擅自累计）', () => {
  // 可靠批次身份（续跑同批次）：正常计数。
  const reliable = checkedStat({ ids: [1, 2], batchReliable: true });
  assert.deepEqual(reliable, { count: 2, reliable: true });
  // 无法可靠识别本轮检查记录：如实未知（count=null），不得给数字。
  const unknown = checkedStat({ ids: [1, 2, 3], batchReliable: false });
  assert.deepEqual(unknown, { count: null, reliable: false });
});

test('197 检查数与保留数两项统计独立（G143 Y02=C 两项不混算）', () => {
  const ids = [1, 1, 2, 3];
  const { count: checked } = checkedStat({ ids, batchReliable: true });
  // 保留数另经归并口径计算：3 个不同检查 ID 中 2 个先前已入库 → 保留 1，与检查数独立取值。
  const recorded = ids.map((id) => ({ source: 'Y', workId: id }));
  const prior = [
    { source: 'Y', workId: 2 },
    { source: 'Y', workId: 3 },
  ];
  assert.equal(checked, 3);
  assert.equal(retainedCount({ recorded, prior }), 1, '保留≠检查（两项口径各自独立计算）');
});

test('198 Y 筛选后保留数＝归并后本轮实际新增；先前已入库作品不计本轮新增', () => {
  const recorded = [
    { source: 'Y', workId: 1 },
    { source: 'Y', workId: 2 },
    { source: 'Y', workId: 3 },
  ];
  // workId 2/3 先前已入库（更早轮次登记）→ 只计 workId 1。
  const prior = [
    { source: 'Y', workId: 2 },
    { source: 'Y', workId: 3 },
  ];
  assert.equal(retainedCount({ recorded, prior }), 1);
  // 无先前记录 → 全部为本轮新增。
  assert.equal(retainedCount({ recorded, prior: [] }), 3);
});

test('198 反例：Y 初筛合格数/请求数/下载张数不得称最终保留（口径只吃登记集合差）', () => {
  // 重复登记（同 ID 重试）不放大保留数——不按请求/候选位次数计。
  const recorded = [
    { source: 'Y', workId: 7 },
    { source: 'Y', workId: 7 },
    { source: 'Y', workId: 7 },
  ];
  assert.equal(retainedCount({ recorded, prior: [] }), 1, '重试多次仍只计 1，不以次数填充');
});

test('200 P 最终合格数＝跨源归并后本轮实际新增作品，非候选 PID 总数或图片文件数', () => {
  // 多页 PID（5 页）归并后只计 1 个作品——不以页数（5）或候选数填充。
  const recorded = [{ source: 'P', workId: 42 }];
  assert.equal(retainedCount({ recorded, prior: [] }), 1, '一个多页 PID＝一个作品');
  // 他源已完整收录（workId 43 已在册）→ 不算本轮新增。
  const recorded2 = [
    { source: 'P', workId: 43 },
    { source: 'P', workId: 44 },
  ];
  const prior = [{ source: 'Y', workId: 43 }];
  assert.equal(retainedCount({ recorded: recorded2, prior }), 1, '跨源归并后已收录者排除');
});

test('205 完整判定＝本轮结束时应收录页全部齐全（不要求全部本轮新下）：旧页齐全新页 3 → 完整=1、新增图片=3', () => {
  const cls = classifyPidPages({
    pages: [page('previous', 'p0'), page('previous', 'p1'), page('new', 'p2'), page('new', 'p3'), page('new', 'p4')],
    totalKnown: true,
  });
  assert.equal(cls.completeness, 'complete');
  assert.equal(cls.newPages, 3);
  assert.equal(cls.isRoundNew, true);
});

test('205 旧有页绝不冒充本轮新增图片：新增页数只数 new 态', () => {
  const cls = classifyPidPages({
    pages: [page('previous', 'p0'), page('previous', 'p1'), page('new', 'p2'), page('new', 'p3'), page('new', 'p4')],
    totalKnown: true,
  });
  assert.equal(cls.newPages, 3, '五页中 2 页以前已收录，本轮新增只计 3 张');
});

test('205 部分归类：以前收录 2、新增 2、余 1 未完成 → 完整新增=0、部分新增=1、新增图片=2', () => {
  const cls = classifyPidPages({
    pages: [page('previous', 'p0'), page('previous', 'p1'), page('new', 'p2'), page('new', 'p3'), page('pending', 'p4')],
    totalKnown: true,
  });
  assert.equal(cls.completeness, 'partial');
  assert.equal(cls.newPages, 2);
  assert.equal(cls.isRoundNew, true);
  assert.deepEqual(cls.pendingPages, ['p4'], '未完成核查或收录的页如实列明');
});

test('212/213 已重复页视为已收录但不冒充本轮新增：G-CAND-212 五页示例三项互斥', () => {
  const cls = classifyPidPages({
    pages: [page('duplicate', 'p0'), page('duplicate', 'p1'), page('new', 'p2'), page('new', 'p3'), page('pending', 'p4')],
    totalKnown: true,
  });
  assert.equal(cls.newPages, 2, '已重复页 p0/p1 绝不冒充本轮新增图片');
  assert.equal(cls.isRoundNew, true);
  assert.equal(cls.completeness, 'partial', 'p4 待确认 → 部分收录，不得宣称完整');
  assert.deepEqual(cls.pendingPages, ['p4'], '待确认页如实列明');
});

test('213 已重复页参与「应收录页齐全」判定：全页已收录（含已重复）且无待确认 → 完整', () => {
  const cls = classifyPidPages({
    pages: [page('duplicate', 'p0'), page('duplicate', 'p1'), page('new', 'p2')],
    totalKnown: true,
  });
  assert.equal(cls.completeness, 'complete', '已重复页＝已收录，不要求全部本轮新下');
  assert.equal(cls.newPages, 1, '只数本轮真实新增的 1 页');
  assert.equal(cls.isRoundNew, true);
});

test('213 反例：纯旧／纯已重复 PID 全页齐全也不算本轮新增', () => {
  const cls = classifyPidPages({
    pages: [page('previous', 'p0'), page('duplicate', 'p1')],
    totalKnown: true,
  });
  assert.equal(cls.completeness, 'complete');
  assert.equal(cls.isRoundNew, false, '完全没有本轮真实新增 → 不算本轮新增 PID');
  assert.equal(cls.newPages, 0);
});

test('205 反例：需至少一页本轮真实新增才归本轮新增 PID；纯旧 PID 全页齐全不计', () => {
  const cls = classifyPidPages({
    pages: [page('previous', 'p0'), page('previous', 'p1')],
    totalKnown: true,
  });
  assert.equal(cls.completeness, 'complete', '页齐全＝完整状态');
  assert.equal(cls.isRoundNew, false, '完全没有新增的旧 PID 不算本轮新增');
  assert.equal(cls.newPages, 0);
});

test('205 反例：无法核实全部应收录页齐全时不得宣称完整（未知不以 0/完整代）', () => {
  const cls = classifyPidPages({ pages: [], totalKnown: false });
  assert.equal(cls.completeness, 'unknown');
  assert.equal(cls.isRoundNew, false);
  assert.equal(cls.newPages, 0, '未收录页不计为新增（0 是实测无新增，非未知冒充）');
});

test('计数器反例矩阵：游标差值/请求次数/命中数/文件数不进计数（源码标识符枚举 0 命中）', () => {
  // 只扫代码体（剥注释后），注释提及禁用词不构成实现。
  const strip = (text) =>
    text
      .replace(/\/\*[\s\S]*?\*\//g, '')
      .replace(/^\s*\/\/.*$/gm, '')
      .replace(/\/\/.*$/gm, '');
  const BANNED = /游标|cursor|requestCount|请求次数|cacheHit|缓存命中|downloadCount|下载数|下载/i;
  for (const [name, file] of [
    ['counters.js', COUNTERS_SRC],
    ['settlement.js', SETTLEMENT_SRC],
  ]) {
    const code = strip(fs.readFileSync(file, 'utf8'));
    assert.equal(BANNED.test(code), false, `${name} 代码体无任何下载/游标/次数/命中类计数来源（G216/G219 分离）`);
  }
});
