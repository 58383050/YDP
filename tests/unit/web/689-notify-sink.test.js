// B05 M5 整改 r4c（R2-B11）：前端组合根不得自造全局可变记录。
// 相似完成通知按 B08 已登记分界经回调下发（右侧固定通知栏归 @B08），
// 组合根只把会话的通知出口接到该回调，不写 window。
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

test('689 组合根通知出口：不写 window，通知经会话回调下发', async () => {
  const main = await readFile(new URL('../../../src/web/main.js', import.meta.url), 'utf8');
  assert.doesNotMatch(main, /__similarityNotified/, 'window 通知数组无消费者，不得保留');
  assert.doesNotMatch(main, /window\.\w+\s*=(?!=)/, '组合根不写 window 全局');
  // 通知出口是会话的可选回调端口（@B08 右侧固定通知栏注入），不是全局记录：
  // 组合根当前无消费者即不注入，端口本身仍是回调契约。
  assert.doesNotMatch(main, /notify:\s*\(/, '无消费者时不注入通知实现');
  const session = await readFile(new URL('../../../src/web/waterfall/similarity-session.js', import.meta.url), 'utf8');
  assert.match(session, /notify\?\.\(/, '通知端口为可选回调');
});
