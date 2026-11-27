// seq 31 (G-CAND-36=A): 仅用户主动生成的脱敏诊断包——后台错误日志、请求诊断与相关任务状态；
// 剔除凭据与敏感路径；不自动生成、不上传。经生产装配 createLogWiring 接线。
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { openDatabase, migrate } from '../../../src/server/db.js';
import { createCrawlRepository } from '../../../src/server/crawl/repository.js';
import { createLogWiring } from '../../../src/server/wiring/log-domain.js';

const SRC = path.resolve(import.meta.dirname, '../../../src');

function wired(t) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'r275-b08-31-'));
  const db = openDatabase(path.join(dir, 'logs.db'));
  migrate(db);
  t.after(() => {
    db.close();
    fs.rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 50 });
  });
  const crawlRepo = createCrawlRepository(db);
  const wiring = createLogWiring({
    db,
    clock: () => 1_700_000_000_000,
    crawlRepo,
    listVersions: () => [],
    identityRepo: { currentName: () => '画师甲' },
  });
  return { crawlRepo, ...wiring };
}

test('B08-31 诊断包含错误日志、请求诊断与相关任务状态', (t) => {
  const { crawlRepo, logJournal, logDiagnostics } = wired(t);
  logJournal.append({ category: 'port', level: 'error', message: '请求诊断：端口 7913 超时' });
  const round = crawlRepo.createRound({ batchId: 'b1', kind: 'incremental', startedAt: 1 });
  const task = crawlRepo.createTask({
    roundId: round.id, artistId: 3, tier: 1, scope: 'incremental', now: 1_699_999_000_000,
  });
  crawlRepo.updateTask(task.id, { status: 'failed_retryable', failCount: 1 });

  const pkg = logDiagnostics.exportPackage();
  assert.equal(pkg.entries.some((row) => row.message.includes('端口 7913 超时')), true);
  assert.deepEqual(pkg.taskStatus.map((row) => [row.id, row.status, row.failCount]), [[task.id, 'failed_retryable', 1]]);
});

test('B08-31 凭据与本机绝对路径 0 命中；URL 路径与错误说明保留', (t) => {
  const { crawlRepo, logJournal, logDiagnostics } = wired(t);
  logJournal.append({
    category: 'task',
    level: 'error',
    message: "ENOENT open 'C:\\Users\\SECRETUSER\\pics\\a.jpg' token=SECRETTOKEN Cookie: sid=SECRETCOOKIE",
    detail: {
      password: 'SECRETPASS',
      share: '\\\\SECRETHOST\\share\\x',
      home: '/home/SECRETHOME/data',
      slash: 'D:/SECRETDIR/lib',
      url: 'https://example.invalid/home/artwork/1',
    },
  });
  const round = crawlRepo.createRound({ batchId: 'b1', kind: 'incremental', startedAt: 1 });
  const task = crawlRepo.createTask({
    roundId: round.id, artistId: 3, tier: 1, scope: 'incremental', now: 1_699_999_000_000,
  });
  crawlRepo.updateTask(task.id, { progressJson: JSON.stringify({ at: 'E:\\SECRETPROGRESS\\x', token: 'SECRETPT' }) });

  const text = JSON.stringify(logDiagnostics.exportPackage());
  assert.equal(/SECRET/.test(text), false, text);
  assert.equal(text.includes('ENOENT open'), true);
  assert.equal(text.includes('https://example.invalid/home/artwork/1'), true);
});

test('B08-31 唯一触发面是用户点击：无自动调用路径、无独立日志页', () => {
  const hits = [];
  const walk = (dir) => {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) walk(full);
      else if (/\.(js|vue)$/.test(entry.name) && /\/api\/logs\/export'|\.exportPackage\(\)/.test(fs.readFileSync(full, 'utf8'))) {
        hits.push(path.relative(SRC, full).split(path.sep).join('/'));
      }
    }
  };
  walk(SRC);
  assert.deepEqual(hits.sort(), ['server/logs/routes.js', 'web/dashboard/LogsModal.vue']);
  const modal = fs.readFileSync(path.join(SRC, 'web/dashboard/LogsModal.vue'), 'utf8');
  assert.match(modal, /data-testid="logs-export" @click="exportPackage"/);
  assert.equal(modal.match(/this\.exportPackage|setInterval|setTimeout/g), null);
});
