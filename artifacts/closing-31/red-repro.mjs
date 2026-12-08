// 红态复现：把本批新增实现的源文件临时换回 HEAD 版本，运行对应新用例取证，再原样恢复。
// 仅用于执行报告的红→绿记录；不进入产品代码，不提交。
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync, spawnSync } from 'node:child_process';

const ROOT = process.cwd();
const BACKUP = path.join(ROOT, 'artifacts/closing-31/red-backup');
const FILES = [
  'src/server/image/format.js',
  'src/server/cover/fetcher.js',
  'src/server/cover/generator.js',
  'src/server/cover/routes.js',
  'src/server/similarity/comparator.js',
  'src/server/artist-panel/query.js',
  'src/web/artist-panel/SourceButtons.vue',
  'src/web/waterfall/WaterfallCard.vue',
  'src/web/waterfall/WaterfallMasonry.vue',
  'src/web/waterfall/cover-api.js',
  'src/web/waterfall/display-prefs-api.js',
  'src/web/shell/SettingsDrawer.vue',
];
const UNTRACKED = ['src/server/identity/account-homepage.js'];
const TESTS = [
  'tests/integration/image/80-static-jxl-chain.test.js',
  'tests/integration/settings/532-thumb-sample.test.mjs',
  'tests/integration/artist-panel/461-verified-home-link.test.mjs',
];

fs.rmSync(BACKUP, { recursive: true, force: true });
fs.mkdirSync(BACKUP, { recursive: true });
const restore = [];
try {
  for (const file of FILES) {
    const src = path.join(ROOT, file);
    const bak = path.join(BACKUP, file);
    fs.mkdirSync(path.dirname(bak), { recursive: true });
    fs.copyFileSync(src, bak);
    restore.push([src, bak]);
    const head = execFileSync('git', ['show', `HEAD:${file}`], { cwd: ROOT, maxBuffer: 16 * 1024 * 1024 });
    fs.writeFileSync(src, head);
  }
  for (const file of UNTRACKED) {
    const src = path.join(ROOT, file);
    const bak = path.join(BACKUP, file);
    fs.mkdirSync(path.dirname(bak), { recursive: true });
    fs.renameSync(src, bak);
    restore.push([src, bak]);
  }
  const run = spawnSync(process.execPath, ['--test', ...TESTS], { cwd: ROOT, encoding: 'utf8', maxBuffer: 32 * 1024 * 1024 });
  const log = `# 红态复现（HEAD 版实现 + 本批新用例）\n$ node --test ${TESTS.join(' ')}\nexit=${run.status}\n\n${run.stdout}\n${run.stderr}`;
  fs.writeFileSync(path.join(ROOT, 'artifacts/closing-31/red-run.log'), log, 'utf8');
  console.log(`red exit=${run.status}`);
} finally {
  for (const [src, bak] of restore) fs.copyFileSync(bak, src);
  fs.rmSync(BACKUP, { recursive: true, force: true });
}
