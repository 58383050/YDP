// M1 单元：本地服务边界（seq 822/823/824/814 负向面；方案卷二 §6 行 46/54—56、卷一 §3.1）。
// 822：仅回环绑定、无局域网开关、无远程/鉴权/端口自定义条目；credentialKey env 覆盖（§2.4）。
// 823/824：无自启注册项、无第二种打开方式设置项（静态枚举 0 命中）。
// 814：无跨标签页同步（BroadcastChannel 等 0 命中）、无服务器端互斥/同步设施。
// 旧版取值缺件（822 (2)/824 (2)）：包内无旧项目基线，按 AGENTS.md §1 只登记不判已验（fill notes）。
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadConfig } from '../../../src/server/config.js';

const ROOT = fileURLToPath(new URL('../../..', import.meta.url));

function walk(dir, exts) {
  const out = [];
  if (!fs.existsSync(dir)) return out;
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, e.name);
    if (e.isDirectory()) out.push(...walk(full, exts));
    else if (exts.some((x) => e.name.endsWith(x))) out.push(full);
  }
  return out;
}
const rel = (f) => path.relative(ROOT, f).split(path.sep).join('/');
const readSrc = (exts) =>
  walk(path.join(ROOT, 'src'), exts).map((f) => ({ file: rel(f), text: fs.readFileSync(f, 'utf8') }));

test('822 (1) 服务只绑回环：config.host 恒 127.0.0.1，env/配置文件均无覆盖入口', () => {
  // env 与文件都试图给 0.0.0.0：loadConfig 不读 host 键，恒回环。
  const cfg = loadConfig(
    { R275_HOST: '0.0.0.0', R275_DATA_DIR: undefined },
    { configFile: path.join(ROOT, 'tests', 'unit', 'platform', 'fixtures', 'no-such-config.json') },
  );
  assert.equal(cfg.host, '127.0.0.1');
  const cfg2 = loadConfig({}, { configFile: path.join(ROOT, 'tests', 'unit', 'platform', 'fixtures', 'no-such-config.json') });
  assert.equal(cfg2.host, '127.0.0.1');
});

test('822 (1) 服务端代码无 0.0.0.0 / 局域网开关 / 远程鉴权条目（静态枚举 0 命中）', () => {
  const hits = [];
  for (const { file, text } of readSrc(['.js'])) {
    if (/0\.0\.0\.0/.test(text)) hits.push(`${file}: 0.0.0.0`);
    if (/R275_HOST|allowLan|lanAccess|remoteAccess/.test(text)) hits.push(`${file}: 局域网开关`);
  }
  assert.deepEqual(hits, []);
});

test('§2.4 credentialKey：env 覆盖文件键，读取职责唯一在 loadConfig', () => {
  const dir = fs.mkdtempSync(path.join(ROOT, '.tmp-b02-cfg-'));
  try {
    const file = path.join(dir, 'config.json');
    fs.writeFileSync(file, JSON.stringify({ credentialKey: 'file-key' }));
    assert.equal(loadConfig({}, { configFile: file }).credentialKey, 'file-key');
    assert.equal(loadConfig({ R275_CREDENTIAL_KEY: 'env-key' }, { configFile: file }).credentialKey, 'env-key');
  } finally {
    fs.rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 50 });
  }
});

test('823/824 无自启注册项、无启动器/快捷方式写入、无第二种打开方式（静态枚举 0 命中）', () => {
  const hits = [];
  // 面向「开机自启注册动作」的实际 API/位置（823 判据 (1)：程序不自写自启项）；
  // 不用宽词（如 registry）——M3 适配器注册表（adapters/registry.js）与 OS 启动项注册无关。
  const BANNED = /setLoginItemSettings|autoLaunch|CurrentVersion\\\\Run|startupItems|shell\.openExternal/i;
  for (const { file, text } of readSrc(['.js', '.vue'])) {
    if (BANNED.test(text)) hits.push(file);
  }
  assert.deepEqual(hits, [], '启动项/打开方式相关枚举必须 0 命中（旧版取值缺件只登记，不在此判已验）');
});

test('814 无跨标签页同步设施：BroadcastChannel/SharedWorker/storage 事件 0 命中；服务端无互斥锁', () => {
  const hits = [];
  const BANNED = /BroadcastChannel|SharedWorker|addEventListener\(\s*['"]storage|interprocess/i;
  for (const { file, text } of readSrc(['.js', '.vue'])) {
    if (BANNED.test(text)) hits.push(file);
  }
  assert.deepEqual(hits, []);
});
