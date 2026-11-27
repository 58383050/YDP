// 683/646（一审 r13 §2.6.6 a／§2.8）：页身份编码唯一权威＝clusterKey；
// 准入页并集不得自行拼第二套同样格式的字符串。
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const PAGE_KEY_LITERAL = /\$\{[^}]*workId[^}]*\}\|\$\{/;

test('683 准入页身份编码只经 clusterKey，不另拼 workId|pageKey', async () => {
  const source = await readFile(
    new URL('../../../src/server/waterfall/admitted-pages.js', import.meta.url),
    'utf8',
  );
  assert.doesNotMatch(source, PAGE_KEY_LITERAL, 'admitted-pages.js 出现第二处页身份拼接');
  assert.match(source, /clusterKey/, '准入页经 clusterKey 消费页身份');
});

