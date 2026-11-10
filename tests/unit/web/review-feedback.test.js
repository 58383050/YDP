// B07 单一表示结构断言（第 5 项）：写请求「结果未知」文案唯一定义于 feedback.js，
// ReviewItem / EvidencePanel / ReviewWorkbench 三条写链共用；不得各处复制字符串或另造变体。
// （同型先例：repair-flow.test.js「执行面只信批准记录」静态断言。）
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const reviewDir = new URL('../../../src/web/review/', import.meta.url);

test('B07 未知结果文案唯一定义：feedback.js 一处定义，三组件 import 共用、不本地复制', () => {
  const feedbackSrc = fs.readFileSync(new URL('feedback.js', reviewDir), 'utf8');
  assert.equal((feedbackSrc.match(/UNKNOWN_RESULT =/g) ?? []).length, 1, 'feedback.js 唯一定义点');
  for (const name of ['ReviewItem.vue', 'EvidencePanel.vue', 'ReviewWorkbench.vue']) {
    const src = fs.readFileSync(new URL(name, reviewDir), 'utf8');
    assert.equal(src.includes("from './feedback.js'"), true, `${name} 经唯一模块共用文案`);
    assert.equal(/const UNKNOWN_RESULT\s*=/.test(src), false, `${name} 不本地定义第二份`);
  }
});
