// 515（G-CAND-536）：三套来源优先级先改草稿，只有「保存更改」成功才统一生效；
// 取消恢复上次保存值；有未保存草稿离开时必须提醒，标签切换/关闭不得静默提交或丢弃。
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { hasPriorityChanges, movePriority } from '../../../src/web/shell/settings-extension/source-priority-model.js';

const ROOT = path.resolve(import.meta.dirname, '../../..');
const section = fs.readFileSync(
  path.join(ROOT, 'src/web/shell/settings-extension/SourcePrioritySection.vue'), 'utf8',
);
const overlaySource = fs.readFileSync(
  path.join(ROOT, 'src/web/shell/settings-extension/ExtensionOverlay.vue'), 'utf8',
);

test('515 三组草稿独立变更；未变更保持原值，取消即回到上次保存值', () => {
  const saved = { image: ['Y', 'P', 'D'], name: ['Y', 'D', 'P'], tag: ['Y', 'D', 'P'] };
  const draft = { ...saved, image: ['P', 'Y', 'D'] };
  assert.equal(hasPriorityChanges(saved, draft), true);
  assert.equal(hasPriorityChanges(saved, { ...saved }), false);
  const restored = { ...saved };
  assert.equal(hasPriorityChanges(saved, restored), false, '取消后草稿等于保存值，无未保存变更');
  assert.deepEqual(movePriority(['Y', 'P', 'D'], ['Y', 'P', 'D'], 'D', 0), ['D', 'Y', 'P']);
  assert.equal(movePriority(['Y', 'P', 'D'], ['Y'], 'D', 0), null, '不可移动来源不产生草稿');
});

test('515 保存只提交改过的组；成功后才换基线，失败保留草稿可重试', () => {
  assert.match(section, /editedGroups\(\)/);
  assert.match(section, /this\.saved = result;\s*this\.draft = \{ \.\.\.result \};/, '保存成功才整体换基线');
  assert.match(section, /catch \(error\)[\s\S]*草稿已保留，可重试/, '失败保留草稿');
  assert.doesNotMatch(section, /autoSave/, '不得新增自动保存');
  const watchBlock = section.slice(section.indexOf('watch:'), section.indexOf('created()'));
  assert.doesNotMatch(watchBlock, /save\(/, 'watch 不得自动调用 save');
});

test('515 取消恢复上次保存值；有草稿时离开必须经提醒路径', () => {
  assert.match(section, /cancel\(\) \{\s*this\.draft = \{ \.\.\.this\.saved \}/);
  assert.match(section, /warning\(\) \{\s*if \(this\.saving\) return SAVING_WARNING;\s*return this\.dirty \? DIRTY_WARNING : null;/);
  assert.match(section, /beforeunload/);
  assert.match(overlaySource, /requestLeave\(proceed\)/);
  assert.match(overlaySource, /leaveWarning\(\)/);
  assert.match(overlaySource, /this\.pending = \{ message: warning\.message/);
  assert.match(overlaySource, /continueLeaving\(\) \{\s*const proceed = this\.pending\.continue;\s*this\.pending = null;/);
  assert.match(overlaySource, /stay\(\) \{\s*this\.pending = null;/);
  assert.match(overlaySource, /@warning-change="pending = null"/, '取消/保存清掉待处理离开确认');
});
