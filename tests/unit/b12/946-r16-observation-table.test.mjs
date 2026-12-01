// B12 M3 r16 W-02／W-03：观测表必须由装配显式注入；反查服务不再剥 artist: 前缀。
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

import { createArtistRenameLookup } from '../../../src/server/identity/artist-rename-service.js';
import { createArtistExistenceWiring } from '../../../src/server/wiring/artist-existence-control.js';
import { startArtistRenameAtStartup } from '../../../src/server/wiring/artist-rename-startup.js';

const MISSING_TABLE = /artist_observation_table_required/;

test('946 r16 W-02 反查装配缺观测表即抛，不静默新建第二张表', () => {
  assert.throws(() => createArtistRenameLookup({ clientFor: () => null }), MISSING_TABLE);
});

test('946 r16 W-02 存在性接线缺观测表即抛', () => {
  assert.throws(() => createArtistExistenceWiring({
    originOf: () => 'https://example.test',
    httpGet: async () => ({ ok: true, status: 200, errorKind: null, body: '[]', headers: {} }),
    acquireExistencePort: () => null,
  }), MISSING_TABLE);
});

test('946 r16 W-02 启动改名装配缺观测表即抛', () => {
  assert.throws(() => startArtistRenameAtStartup({
    identityRepo: {},
    library: {},
    clients: () => null,
    pool: {},
    publish: () => {},
  }), MISSING_TABLE);
});

test('946 r16 W-03 反查服务已无 artist: 前缀剥离', () => {
  const text = fs.readFileSync(
    path.join(process.cwd(), 'src/server/identity/artist-rename-service.js'),
    'utf8',
  );
  assert.equal(text.includes('artistTagOf'), false);
  assert.equal(text.includes("startsWith('artist:')"), false);
});
