import test from 'node:test';
import assert from 'node:assert/strict';
import { downloadIntegrationFixture } from './_fixture.js';
import { createCardResolver } from '../../../src/server/download/card-resolver.js';
import { createDanbooruClient } from '../../../src/server/platform/adapters/danbooru.js';
import { createGalleryBooruClient } from '../../../src/server/platform/adapters/gallery-booru.js';
import { createMoebooruClient } from '../../../src/server/platform/adapters/yandere.js';
import { createMetadata } from '../../../src/server/platform/works/metadata.js';
import { createVersions } from '../../../src/server/platform/works/versions.js';

function setup(t, source, client) {
  const f = downloadIntegrationFixture(t, { resolveCard: card => resolver(card) });
  f.db.exec("INSERT INTO artist(id,status) VALUES(1,'confirmed'); INSERT INTO work(id,created_at) VALUES(731,1)");
  f.library.repo.upsertFolder({ artistId: 1, relPath: 'M' });
  createVersions(f.db).insertVersion({ workId: 731, source, sourcePid: '731', resolution: '2000x900', now: 2 });
  const resolver = createCardResolver({
    cardOf: () => ({ artistId: 1, sources: [{ source, sourcePid: '731' }],
      tags: ['stale', 'alpha'], tagTypes: { alpha: 'general' } }),
    priority: { pick: () => source }, artistNameOf: () => 'M', clients: () => client,
  });
  return f;
}

const tags = ['z', 'M', 'alpha', 'halo', 'series', 'group', 'untyped'];
const classified = { M: 'artist', alpha: 'character', halo: 'general', series: 'copyright', group: 'circle' };
for (const [mode, types, expected] of [
  ['有明确分类', classified, 'M alpha group series untyped z'],
  ['缺分类不能借用旧卡片分类', undefined, 'M alpha group halo series untyped z'],
]) {
  for (const gallery of [false, true]) {
    test('71/1030 Y 选中响应 → 任务，' + mode + ' gallery=' + gallery, async t => {
      const work = { tags: [...tags], tagTypes: types && { ...types }, width: 2000, height: 900,
        fileUrl: 'https://files.yande.re/image/731.png',
        galleryName: gallery ? ['yandere_731_hash.png'] : undefined };
      const f = setup(t, 'Y', { fetchPosts: async () => ({ ok: true, works: [work] }) });
      const metadata = createMetadata(f.db);
      metadata.applyVisit({ workId: 731, source: 'Y', tags: work.tags, tagTypes: work.tagTypes, now: 3 });
      const result = await f.service.requestCard({ workId: 731, pageKey: null });
      assert.equal(result.created, true);
      assert.deepEqual(metadata.tagFactsOf(731), { tags, types: types ?? {} });
      assert.deepEqual(work.tags, tags);
      assert.deepEqual(work.tagTypes, types);
      assert.equal(f.repo.getTask(result.task.id).target_rel_path, 'M/yande.re 731 ' + expected + '.png');
    });
  }
}

function danbooru() {
  return createDanbooruClient({ gallery: async () => ({ ok: true, body: [{
    id: 731, file_url: 'https://cdn.donmai.us/original/731.jpg', image_width: 2000, image_height: 900,
    tag_string: 'series M halo translated alpha', tag_string_artist: 'M',
    tag_string_character: 'alpha', tag_string_copyright: 'series',
    tag_string_general: 'halo', tag_string_meta: 'translated', galleryName: ['danbooru_731_hash.jpg'],
  }] }) });
}

test('604/71 D 抓取和持久化仍含 general 与 meta 原词', async t => {
  const client = danbooru();
  const f = setup(t, 'D', client);
  const { works: [work] } = await client.fetchPosts({ tags: 'id:731' });
  const metadata = createMetadata(f.db);
  metadata.applyVisit({ workId: 731, source: 'D', tags: work.tags, tagTypes: work.tagTypes, now: 3 });
  const facts = metadata.tagFactsOf(731);
  assert.deepEqual(facts.tags, ['series', 'M', 'halo', 'translated', 'alpha']);
  assert.deepEqual(facts.types, work.tagTypes);
  assert.equal(facts.types.halo, 'general');
  assert.ok(facts.types.translated);
});

test('1030 D 原件 14374–14403、15372 只显示画师/版权/角色，meta 随 general 隐藏', async t => {
  const f = setup(t, 'D', danbooru());
  const result = await f.service.requestCard({ workId: 731, pageKey: null });
  assert.equal(result.created, true);
  assert.equal(result.task.target_rel_path, 'M/danbooru 731 M alpha series.jpg');
});

for (const [source, prefix] of [['G', 'gelbooru'], ['R34', 'rule34'], ['S', 'sakugabooru']]) {
  test('604/1030 ' + source + ' 真实适配器 → 分类存储与正式文件名', async t => {
    const origin = 'https://site.invalid';
    const gallery = async () => ({ ok: true, body: [{
      id: 731, tags: 'series M halo alpha', tags_artist: 'M', tags_character: 'alpha',
      tags_copyright: 'series', tags_general: 'halo', width: 2000, height: 900,
      file_url: origin + '/731.jpg', galleryName: [prefix + '_731_hash.jpg'],
    }] });
    const client = source === 'S' ? createMoebooruClient({ origin, gallery })
      : createGalleryBooruClient(origin, gallery);
    const f = setup(t, source, client);
    const { works: [work] } = await client.fetchPosts({ tags: 'id:731' });
    const metadata = createMetadata(f.db);
    metadata.applyVisit({ workId: 731, source, tags: work.tags, tagTypes: work.tagTypes, now: 3 });
    const result = await f.service.requestCard({ workId: 731, pageKey: null });
    assert.deepEqual(metadata.tagFactsOf(731), {
      tags: ['series', 'M', 'halo', 'alpha'],
      types: { series: 'copyright', M: 'artist', halo: 'general', alpha: 'character' },
    });
    assert.equal(result.created, true);
    assert.equal(result.task.target_rel_path, 'M/' + prefix + ' 731 M alpha series.jpg');
  });
}
