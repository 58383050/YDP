// seq 502（F06）：合并导入与整库恢复同在“导入与恢复”分区，请求与状态各归一个组件。
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

const read = (name) => readFileSync(`src/web/settings/${name}.vue`, 'utf8');

test('502 合并导入组件不承载恢复，恢复组件不承载合并导入', () => {
  assert.doesNotMatch(read('ImportPanel'), /\/api\/backup\/restore|restoreMessage/);
  const restore = read('BackupRestoreList');
  assert.match(restore, /\/api\/backup\/restore/);
  assert.doesNotMatch(restore, /\/api\/import/);
});

test('502 两个组件由页面组合进同一个“导入与恢复”分区', () => {
  assert.match(
    read('DataManagementPage'),
    /<section\b[^>]*>(?:(?!<\/section>)[\s\S])*导入与恢复(?:(?!<\/section>)[\s\S])*<ImportPanel\b(?:(?!<\/section>)[\s\S])*<BackupRestoreList\b(?:(?!<\/section>)[\s\S])*<\/section>/,
  );
});
