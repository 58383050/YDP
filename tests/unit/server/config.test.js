import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { loadConfig } from '../../../src/server/config.js';

test('m0-config-defaults', () => {
  const config = loadConfig({});
  assert.equal(config.host, '127.0.0.1');
  assert.equal(config.port, 3001);
  assert.equal(config.platformBaseUrl, 'https://www.pixiv.net');
  assert.ok(path.isAbsolute(config.dataDir));
  assert.equal(config.dbFile, path.join(config.dataDir, 'r275.db'));
  assert.equal(config.libraryRoot, path.join(config.dataDir, 'library'));
});

test('m0-config-env-overrides', () => {
  const config = loadConfig({
    R275_PORT: '8123',
    R275_DATA_DIR: '/tmp/r275-data',
    R275_LIBRARY_ROOT: '/tmp/r275-lib',
    R275_PLATFORM_BASE_URL: 'https://example.test',
  });
  assert.equal(config.port, 8123);
  assert.equal(config.dataDir, '/tmp/r275-data');
  assert.equal(config.dbFile, path.join('/tmp/r275-data', 'r275.db'));
  assert.equal(config.libraryRoot, '/tmp/r275-lib');
  assert.equal(config.platformBaseUrl, 'https://example.test');
});

test('m0-config-file-loads-and-env-overrides', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'r275-m0-config-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 50 }));
  const configFile = path.join(dir, 'config.json');
  fs.writeFileSync(
    configFile,
    JSON.stringify({
      port: 4321,
      dataDir: path.join(dir, 'data'),
      libraryRoot: path.join(dir, 'lib'),
      platformBaseUrl: 'https://from-file.test',
    }),
  );

  const fromFile = loadConfig({}, { configFile });
  assert.equal(fromFile.port, 4321);
  assert.equal(fromFile.dataDir, path.join(dir, 'data'));
  assert.equal(fromFile.libraryRoot, path.join(dir, 'lib'));
  assert.equal(fromFile.platformBaseUrl, 'https://from-file.test');
  assert.equal(fromFile.dbFile, path.join(path.join(dir, 'data'), 'r275.db'));

  const envWins = loadConfig({ R275_PORT: '9999' }, { configFile });
  assert.equal(envWins.port, 9999);
  assert.equal(envWins.dataDir, path.join(dir, 'data'));
  assert.equal(envWins.platformBaseUrl, 'https://from-file.test');

  const missingFile = loadConfig({}, { configFile: path.join(dir, 'absent.json') });
  assert.equal(missingFile.port, 3001);
  assert.ok(!fs.existsSync(path.join(dir, 'absent.json')));
});

// R15：只有「文件不存在」是合法缺省；目录等其它读失败不得静默回退为默认配置。
test('配置路径是目录时不静默回退默认配置', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'r275-m0-config-dir-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 50 }));
  assert.throws(() => loadConfig({}, { configFile: dir }), /cannot read config file/);
});
