import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createSurfaceScan } from '../../helper/b11-surface-scan.mjs';
import { loadConfig } from '../../../src/server/config.js';

const ROOT = fileURLToPath(new URL('../../..', import.meta.url));
const scan = createSurfaceScan(ROOT);

test('B11-seq44 仅回环监听且无手机只读入口', () => {
  const config = scan.read('src/server/config.js');
  const host = config.match(/host:\s*'([^']+)'/)?.[1];
  assert.equal(host, '127.0.0.1', '宿主绑定恒为回环');
  assert.equal(/R275_HOST/.test(config), false, '无 host 覆盖入口');
  assert.equal(loadConfig({ R275_HOST: '0.0.0.0', R275_DATA_DIR: undefined }, { configFile: path.join(ROOT, '__b11_no_config__.json') }).host, '127.0.0.1');
  const main = scan.read('src/server/main.js');
  assert.equal(/server\.listen\(config\.port,\s*config\.host\s*(?:,|\))/.test(main), true, '监听沿用 config.host');
  assert.equal((main.match(/server\.listen\(/g) ?? []).length, 1, '只有一处监听');
  assert.deepEqual(scan.pathHits('(lan|mobile|remote|share|phone)'), [], '不得注册局域网/手机/分享路由');
  assert.deepEqual(scan.codeHits(scan.sourceFiles('src'), "['\"]0\\.0\\.0\\.0['\"]"), [], '无 0.0.0.0 监听字面');
  const status = scan.read('src/server/library/path-config.js');
  assert.match(status, /root:/, '保留本机图库根');
  assert.match(status, /backupDir:/, '保留备份目录');
});
