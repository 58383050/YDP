// 464（G-CAND-485）：主页链接按钮没有持续选中态；故障/待确认专用状态仍优先。
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import tokens from '../../../src/web/shell/tokens.json' with { type: 'json' };

const ROOT = path.resolve(import.meta.dirname, '../../..');
const source = fs.readFileSync(path.join(ROOT, 'src/web/artist-panel/SourceButtons.vue'), 'utf8');
const template = source.slice(0, source.indexOf('</template>'));

test('464 主页链接按钮无持续选中字段/样式', () => {
  assert.doesNotMatch(template, /selected/, '模板不得新增 selected 字段/样式');
  assert.doesNotMatch(template, /:class="[^"]*selected/, '不得按选中态切类');
  assert.match(template, /:href="item\.homepageUrl \|\| undefined"/);
});

test('464 故障/待确认专用状态仍由真实健康数据优先', () => {
  assert.match(template, /item\.kind/, '故障/待确认状态仍由 item.kind 决定');
  assert.match(source, /homepage_fault/);
  assert.match(source, /identity_pending/);
  assert.equal(tokens.accountButtons.fault.main, '#A54438');
  assert.equal(tokens.accountButtons.identityPending.main, '#66509B');
  assert.match(source, /--sb-fault|fault\.main|IDENTITY/);
});
