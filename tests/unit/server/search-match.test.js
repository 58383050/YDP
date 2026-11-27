// B04 M5 文本匹配单测（350/351/353/354/355/361；方案 §8.9）。
// 匹配唯一实现＝src/server/search-match.js；本文件只验证语义，不复制实现。
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  foldText,
  matchesTerm,
  matchesTerms,
  pinyinMatches,
  splitTerms,
} from '../../../src/server/search-match.js';
import table from '../../../src/server/pinyin-table.json' with { type: 'json' };

// 字段类别由调用方保留传入：texts＝普通包含（显示名/别名/合法账号）；pinyinNames＝只放显示名。
const fields = (texts, pinyinNames = []) => ({ texts, pinyinNames });

test('353 拉丁大小写折叠：字段与关键词同一折叠，UID 精确检索不受影响（本函数不做 UID 查询）', () => {
  assert.equal(foldText('Ming123'), 'ming123');
  assert.equal(matchesTerm(fields(['Ming123']), 'MING'), true);
  assert.equal(matchesTerm(fields(['ming123']), 'Ming'), true);
  assert.equal(matchesTerm(fields(['Ming123']), 'ming1'), true);
});

test('350/351 连续子串任意位置包含：显示名、账号、别名任一命中', () => {
  assert.equal(matchesTerm(fields(['ming123']), '123'), true, '351：中段包含');
  assert.equal(matchesTerm(fields(['小明']), '明'), true, '351：中文中段包含');
  assert.equal(matchesTerm(fields(['小明', 'ming123']), 'ming'), true, '350：账号字段命中');
  assert.equal(matchesTerm(fields(['小明', 'ming123']), '不存在'), false);
});

test('354/355 拼音派生只对真实中文显示名：别名与合法账号不派生（授权边界）', () => {
  // 反例（二审 E02）：显示名 Actual、别名 小明、账号显示名 星空猫。
  const f = fields(['Actual', '小明', 'uid-1', '星空猫'], ['Actual']);
  assert.equal(matchesTerm(f, 'xiaoming'), false, '别名 小明 不得被拼音命中');
  assert.equal(matchesTerm(f, 'xm'), false, '别名不得被首字母命中');
  assert.equal(matchesTerm(f, 'xingkongmao'), false, '账号显示名不得被拼音命中');
  assert.equal(matchesTerm(f, 'xkm'), false, '账号显示名不得被首字母命中');
  assert.equal(matchesTerm(f, '小明'), true, '别名仍可被普通文本包含命中');
  // 显示名本身是中文时，拼音派生照常生效。
  assert.equal(matchesTerm(fields(['小明'], ['小明']), 'xiaoming'), true);
  assert.equal(matchesTerm(fields(['小明'], ['小明']), 'xm'), true);
});

test('354 中文显示名完整拼音命中（真实数据源派生，不新增别名/账号）', () => {
  assert.equal(pinyinMatches('小明', 'xiaoming'), true);
  assert.equal(pinyinMatches('星空猫', 'xingkongmao'), true);
  assert.equal(pinyinMatches('小明', 'xiaom'), false, '拼音必须完整消费到字边界');
});

test('355 逐字首字母缩写命中，且与全拼互不替代', () => {
  assert.equal(pinyinMatches('小明', 'xm'), true);
  assert.equal(pinyinMatches('星空猫', 'xkm'), true);
  assert.equal(pinyinMatches('小明', 'mx'), false);
});

test('354/355 多音字按读音集合匹配，不枚举组合；无读音字按字面（如实，不缩减范围）', () => {
  assert.equal(pinyinMatches('曾', 'ceng'), true, '多音字读音集合含 ceng');
  assert.equal(pinyinMatches('曾', 'zeng'), true, '多音字读音集合含 zeng');
  assert.equal(pinyinMatches('Aya', 'aya'), true, '无读音字符按字面匹配');
});

test('361 多关键词逐词 AND、可跨字段；单词命中不展示', () => {
  const f = fields(['小明', 'ming123'], ['小明']);
  assert.equal(matchesTerms(f, splitTerms('小明 ming')), true, '不同词分别命中不同字段');
  assert.equal(matchesTerms(f, splitTerms('小明 星空')), false, '存在未命中词即排除');
  assert.equal(matchesTerms(f, splitTerms('ming')), true);
  assert.equal(matchesTerms(f, splitTerms('  ')), true, '空查询不过滤');
});

test('354 拼音数据文件覆盖：数据源全部单字读音（>20000 字），不人为限定常用字', () => {
  const chars = Object.keys(table);
  assert.ok(chars.length > 20000, `覆盖字数 ${chars.length}`);
  for (const ch of ['小', '明', '星', '空', '猫', '曾', '长']) {
    assert.ok(typeof table[ch] === 'string' && table[ch].length > 0, `缺字：${ch}`);
  }
});
