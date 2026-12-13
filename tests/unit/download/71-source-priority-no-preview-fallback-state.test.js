// 71 (G-CAND-77)：正式下载按图片维取源，Y 缺席时比较 P 和 D。
import test from 'node:test';
import { baseOrder } from '../../../src/server/platform/priority.js';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { createCardResolver } from '../../../src/server/download/card-resolver.js';

const ROOT = path.resolve(import.meta.dirname, '../../..');

test('71 P 临时不可访问时正式下载不降级 D；仅 P 永久失效才按较低有效源继续', async () => {
  let pOutcome = 'http_429';
  const resolver = createCardResolver({
    cardOf: () => ({
      artistId: 1,
      tags: ['tag1'],
      sources: [
        { source: 'P', sourcePid: '100', status: 'available' },
        { source: 'D', sourcePid: '200', status: 'available' },
      ],
    }),
    priority: { pick: (dimension, isUsable) => baseOrder(dimension).find(isUsable) ?? null },
    clients: (src) => {
      if (src === 'P') {
        return {
          fetchIllustPages: async () => ({ ok: false, outcome: pOutcome }),
        };
      }
      return {
        fetchPosts: async () => ({
          ok: true,
          works: [{ fileUrl: 'https://example.test/d/200.jpg', fileSize: 1000 }],
        }),
      };
    },
    session: () => ({ cookies: 'ok' }),
    artistNameOf: () => '画师甲',
  });

  const tempFail = await resolver({ workId: 1, pageKey: 'p0' });
  assert.deepEqual(tempFail, { deferred: true }, 'P 临时失败时等待 P 恢复，不改从 D 下载');

  pOutcome = 'source_confirmed_deleted';
  const permFallback = await resolver({ workId: 1, pageKey: 'p0' });
  assert.equal(permFallback.sourcePid, '200', 'P 确认永久失效后才按 D 继续');
  assert.equal(permFallback.url, 'https://example.test/d/200.jpg');
});

test('71 高清预览与下载面板不新增实际取图平台或临时回退专门可见状态', () => {
  const uiFiles = [
    'src/web/waterfall/PreviewDialog.vue',
    'src/web/waterfall/PreviewImage.vue',
    'src/web/waterfall/PreviewToolbar.vue',
    'src/web/waterfall/DownloadPanel.vue',
  ];
  for (const rel of uiFiles) {
    const text = fs.readFileSync(path.join(ROOT, rel), 'utf8');
    assert.equal(/实际取图平台|临时回退|previewSource|fallbackSource/i.test(text), false, `${rel} 不得新增预览取图平台/临时回退可见状态`);
  }
});
