import test from 'node:test';
import assert from 'node:assert/strict';
import { createCoverFetcher } from '../../../src/server/cover/fetcher.js';
import sharp from 'sharp';

test('883 封面优先复用本地已有原图：命中内容键时不生成新图', async () => {
  const raw = Buffer.alloc(32 * 32 * 3, 0);
  for (let i = 0; i < raw.length; i += 1) raw[i] = (i * 17) % 256;
  const localBytes = await sharp(raw, { raw: { width: 32, height: 32, channels: 3 } }).png().toBuffer();
  let remoteCalls = 0;
  const fetcher = createCoverFetcher({
    priority: { pick: () => 'p' },
    clients: () => ({ fetchPosts: async () => { remoteCalls += 1; return { ok: false }; } }),
    session: () => null,
    readBytes: () => localBytes,
  });
  const result = await fetcher.fetchCover({ relPath: 'artist/883.png', versions: [] }, 'preview');
  assert.equal(result.ok, true);
  assert.equal(result.contentType, 'image/webp');
  assert.equal(remoteCalls, 0, '本地原图已经确认对应封面，不请求远端');
});
