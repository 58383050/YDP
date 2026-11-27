// seq 39 (G-CAND-44=B): 不新增单独导出人工审核决定清单；既有审核记录导出与诊断包不动。
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const SRC = path.resolve(import.meta.dirname, '../../../src');

function files(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(dir, entry.name);
    return entry.isDirectory() ? files(full) : [full];
  });
}

const sources = () =>
  files(SRC)
    .filter((file) => /\.(js|vue)$/.test(file))
    .map((file) => [path.relative(SRC, file).split(path.sep).join('/'), fs.readFileSync(file, 'utf8')]);

test('B08-39 审核与决定相关的导出端点只有既有 /api/review/records/export', () => {
  const routes = new Set();
  for (const [, text] of sources()) {
    for (const match of text.matchAll(/path:\s*'(\/api\/[^']*export[^']*)'/g)) routes.add(match[1]);
  }
  assert.deepEqual(
    [...routes].filter((route) => /review|decision|attribution/.test(route)),
    ['/api/review/records/export'],
  );
});

test('B08-39 界面无「决定清单」导出入口，通知域无任何导出面', () => {
  for (const [file, text] of sources()) {
    if (file.startsWith('web/')) assert.equal(/决定清单/.test(text), false, file);
    if (file.startsWith('server/notifications/')) assert.equal(/\/export/.test(text), false, file);
  }
});
