// 71 (G-CAND-77)：正式下载按 P>Y>D 及临时/永久判定执行（P 临时不可访问不降级 Y/D，仅永久下架才降级）；
// 高清预览与下载面板不新增「实际取图平台/是否临时回退」专门可见状态。
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { createCardResolver } from '../../../src/server/download/card-resolver.js';

const ROOT = path.resolve(import.meta.dirname, '../../..');

test('71 P 临时不可访问时正式下载不降级 Y/D；仅 P 永久失效才按较低有效源继续', async () => {
  let pOutcome = 'http_429';
  const resolver = createCardResolver({
    cardOf: () => ({
      artistId: 1,
      tags: ['tag1'],
      sources: [
        { source: 'P', sourcePid: '100', status: 'available' },
        { source: 'Y', sourcePid: '200', status: 'available' },
      ],
    }),
    priority: { pick: (_dim, isUsable) => ['P', 'Y', 'D'].find((s) => isUsable(s)) ?? null },
    clients: (src) => {
      if (src === 'P') {
        return {
          fetchIllustPages: async () => ({ ok: false, outcome: pOutcome }),
        };
      }
      return {
        fetchPosts: async () => ({
          ok: true,
          works: [{ fileUrl: 'https://files.yande.re/image/abc/yande.re%20200%20tag1.jpg', fileSize: 1000 }],
        }),
      };
    },
    session: () => ({ cookies: 'ok' }),
    artistNameOf: () => '画师甲',
  });

  const tempFail = await resolver({ workId: 1, pageKey: 'p0' });
  assert.deepEqual(tempFail, { deferred: true }, 'P 临时失败时等待 P 恢复，不改从 Y 下载');

  pOutcome = 'source_confirmed_deleted';
  const permFallback = await resolver({ workId: 1, pageKey: 'p0' });
  assert.equal(permFallback.sourcePid, '200', 'P 确认永久失效后才按 Y 继续');
  assert.match(permFallback.url, /yande\.re/);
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
