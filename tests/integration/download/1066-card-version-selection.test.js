// 1066/DL-01：卡片入口的真实链路（HTTP 假站点 → Moebooru 适配器 → 卡片解析 → 下载准入）
// 必须产出同尺寸小版候选与原始尺寸，使 source-selection 在有大版小版时分流。
import test from 'node:test';
import assert from 'node:assert/strict';
import { fakeMoebooru } from '../platform/_fixture.js';
import { createMoebooruClient } from '../../../src/server/platform/adapters/yandere.js';
import { createCardResolver } from '../../../src/server/download/card-resolver.js';
import { downloadFixture } from '../../unit/download/_fixture.js';

const MiB = 1024 * 1024;

async function cardCase(t, post) {
  const fake = await fakeMoebooru(t, { posts: [post] });
  const client = createMoebooruClient({ origin: fake.origin });
  const workId = Number(post.id);
  const resolveCard = createCardResolver({
    cardOf: (id) =>
      id === workId
        ? { artistId: 1, sources: [{ source: 'Y', sourcePid: String(post.id), status: 'ok' }] }
        : null,
    priority: { pick: (kind, has) => (has('Y') ? 'Y' : null) },
    clients: () => client,
    session: () => null,
    artistNameOf: () => '画师甲',
  });
  const f = downloadFixture(t, { resolveCard });
  const result = await f.service.requestCard({ workId, pageKey: 'p0', tier: 'hd', angle: 0 });
  return { result, task: result.task };
}

const base = (id, extra) => ({
  id,
  md5: `md5-${id}`,
  file_url: `https://yande.re/original/${id}.png`,
  file_size: 40 * MiB,
  width: 2000,
  height: 1000,
  source: `https://yande.re/post/show/${id}`,
  created_at: 1700000000,
  ...extra,
});

test('1066 卡片入口产出小版候选：选中小版并回写真实扩展名', async (t) => {
  const { result, task } = await cardCase(
    t,
    base(9101, {
      jpeg_url: 'https://yande.re/static/9101.jpg',
      jpeg_file_size: 30 * MiB,
      jpeg_width: 2000,
      jpeg_height: 1000,
    }),
  );
  assert.equal(result.created, true);
  assert.equal(task.lossy, 1, '存在同尺寸小版必须走小版');
  assert.equal(task.stream, 0);
  assert.equal(task.ext, 'jpg', '扩展名取自选定版本');
  assert.equal(task.target_rel_path.endsWith('.jpg'), true, '目标路径与选定版本一致');
  assert.equal(task.url, 'https://yande.re/static/9101.jpg');
});

test('1066 卡片入口无小版且超阈值：走分块流式', async (t) => {
  const { result, task } = await cardCase(t, base(9102));
  assert.equal(result.created, true);
  assert.equal(task.lossy, 0);
  assert.equal(task.stream, 1, '超过 32MiB 且无小版必须流式');
  assert.equal(task.ext, 'png');
  assert.equal(task.target_rel_path.endsWith('.png'), true);
});

test('1066 卡片入口阈值内：不选小版也不流式', async (t) => {
  const { result, task } = await cardCase(
    t,
    base(9103, {
      file_size: 1 * MiB,
      jpeg_url: 'https://yande.re/static/9103.jpg',
      jpeg_file_size: 900 * 1024,
      jpeg_width: 2000,
      jpeg_height: 1000,
    }),
  );
  assert.equal(result.created, true);
  assert.equal(task.lossy, 0);
  assert.equal(task.stream, 0);
});
