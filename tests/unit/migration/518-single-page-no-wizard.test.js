// B07 M3 seq 518（G-CAND-539）：当前目录、目标、核验结果、风险、执行与结果同屏，没有分步向导。
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  checkLines, progressLabel, riskLabel, selectedRoots,
} from '../../../src/web/settings/migration-model.js';
import { read, stripComments } from './_scan.js';

test('518 单页同屏呈现全部区块，无下一步/步骤器', () => {
  const panel = stripComments(read('src/web/settings/MigrationPanel.vue'));
  for (const marker of [
    'migration-current-gallery', 'migration-current-package', 'migration-target-', 'migration-risks',
    'migration-check-result', 'migration-start', 'migration-status',
  ]) {
    assert.ok(panel.includes(marker), marker);
  }
  assert.doesNotMatch(panel, /下一步|上一步|v-stepper|wizard|currentStep/i);
});

test('518 只提交用户勾选的根，两根各自目标与方式', () => {
  const drafts = {
    gallery: { selected: true, target: ' D:/new ', mode: 'copy' },
    package: { selected: false, target: 'D:/pkg', mode: 'manual' },
  };
  assert.deepEqual(selectedRoots(drafts), [{ root: 'gallery', mode: 'copy', target: 'D:/new' }]);
});

test('518 核验与进度文字只反映服务端事实', () => {
  const lines = checkLines({
    checks: {
      path: true, permissions: true, space: { needed: 10, available: 20 },
      files: { total: 2, identical: 1, pending: 1 }, index: { missing: 0 }, conflicts: [],
    },
  });
  assert.ok(lines.includes('文件：共 2，目标已一致 1，缺少 1'));
  assert.equal(progressLabel({ mode: 'copy', phase: 'copying', total: 4, copied: 1 }), '已复制并校验 1/4');
  assert.equal(progressLabel({ mode: 'manual', phase: 'verifying', total: 0, copied: 0 }), '等待核验与切换');
  assert.match(riskLabel('migration_conflict'), /不会覆盖/);
});
