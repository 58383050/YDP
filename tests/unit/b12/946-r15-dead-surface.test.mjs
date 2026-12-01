// B12 M3 r15 F-08：删除只被测试使用的 exists 覆盖面与不可达兜底。
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

import { startArtistRenameAtStartup } from '../../../src/server/wiring/artist-rename-startup.js';

test('946 r15 F-08 未注入真实闸时 exists 覆盖不再放行改名', async () => {
  const state = { name: 'Old', folder: 'Old' };
  const job = startArtistRenameAtStartup({
    identityRepo: {
      transaction: (fn) => fn(),
      nameSourceOrder: () => ['Y', 'D', 'P'],
      currentSourceNames: () => ({}),
      currentName: () => state.name,
      setSourceName: () => {},
      setCurrentName: () => {},
    },
    library: {
      repo: {
        listFolders: () => [{ artist_id: 1, rel_path: state.folder }],
        listFiles: () => [{ rel_path: '101 p0 Old.jpg', present: 1 }],
      },
      renamer: { renameArtistFolderWithIdentity: () => ({ ok: true, renamed: true }) },
    },
    clients: () => ({
      fetchIllust: async () => ({ ok: true, illust: { sourceWorkId: '88' } }),
      fetchUser: async () => ({ ok: true, user: { uid: '88', name: 'New' } }),
    }),
    pool: { acquire: () => ({ wait: Promise.resolve({ port: 7911, release() {} }) }) },
    publish: () => {},
    exists: async () => ({ verdict: 'present' }),
    markUnavailable: () => {},
    observations: new Map(),
  });

  const result = await job.run();

  assert.equal(result.renamed, 0);
  assert.deepEqual(result.skipped.map((item) => item.reason), ['artist_uncertain']);
  assert.equal(state.folder, 'Old');
});

test('946 r15 F-08 二次选择与不可达兜底已删除', () => {
  const startup = fs.readFileSync(
    path.join(process.cwd(), 'src/server/wiring/artist-rename-startup.js'),
    'utf8',
  );
  assert.equal(startup.includes('passThroughExists'), false);
  const rename = fs.readFileSync(
    path.join(process.cwd(), 'src/server/wiring/artist-rename.js'),
    'utf8',
  );
  assert.equal(rename.includes('verdicts.length === 0'), false);
});
