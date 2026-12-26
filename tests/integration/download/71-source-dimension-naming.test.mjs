import test from 'node:test';
import assert from 'node:assert/strict';
import { createCardResolver } from '../../../src/server/download/card-resolver.js';
import { createMetadata } from '../../../src/server/platform/works/metadata.js';
import { createPriorityResolver } from '../../../src/server/platform/priority.js';
import { archiveArtistName } from '../../../src/server/identity/names.js';
import { downloadIntegrationFixture } from './_fixture.js';

const commonTags = ['GeneralTag', 'Character', 'Group', 'UnknownTag'];
const commonTypes = { GeneralTag: 'general', Character: 'character', Group: 'circle' };
const dTags = ['DGeneral', 'DCharacter', 'DGroup', 'DUnknown'];
const dTypes = { DGeneral: 'general', DCharacter: 'character', DGroup: 'circle' };
const pTags = ['PGeneral', 'PUnknown'];
const pTypes = { PGeneral: 'general' };

const allNames = { y: 'YArtist', d: 'DArtist', p: 'PArtist' };

function seedWork(f, statuses, { names = allNames } = {}) {
  f.db.prepare('INSERT INTO work(id, created_at) VALUES (?, ?)').run(700, 1);
  const insert = f.db.prepare(
    'INSERT INTO work_source(work_id, source, source_pid, status, posted_at) VALUES (?, ?, ?, ?, ?)',
  );
  for (const source of ['Y', 'D', 'P']) {
    insert.run(700, source, '700', statuses[source], 1);
  }
  const artist = f.identityRepo.createArtist({ status: 'confirmed' });
  f.identityRepo.setSourceNames(artist, names);
  f.identityRepo.setCurrentName(artist, Object.values(names)[0], Object.keys(names)[0]);
  const priority = createPriorityResolver(f.db);
  const metadata = createMetadata(f.db, { priority });
  for (const [source, tags, tagTypes] of [
    ['Y', commonTags, commonTypes],
    ['D', dTags, dTypes],
    ['P', pTags, pTypes],
  ]) {
    metadata.applyTagsFromVisit({ workId: 700, source, tags, tagTypes });
  }
  const facts = metadata.tagFactsOf(700, { withSource: true });
  return { artist, priority, facts };
}

function clientsFor(tagsBySource) {
  return source => source === 'P'
    ? {
        fetchIllustPages: async () => ({
          ok: true,
          pages: [{ originUrl: 'https://i.pximg.net/img-original/img/700_p0.jpg', width: 2000, height: 1000 }],
        }),
      }
    : {
        fetchPosts: async () => ({
          ok: true,
          works: [{
            fileUrl: source === 'Y'
              ? 'https://files.yande.re/image/700.png'
              : 'https://cdn.donmai.us/original/ab/cd/700.jpg',
            tags: [...tagsBySource[source]],
            width: 2000,
            height: 1000,
          }],
        }),
      };
}

const scenarios = [
  {
    name: 'Y 可用：图片、名称和标签均取 Y，general 隐藏且标签 Ordinal 排序',
    statuses: { Y: 'available', D: 'available', P: 'available' },
    tagSource: 'Y',
    imageSource: 'Y',
    imageTags: commonTags,
    names: allNames,
    artistName: 'YArtist',
    expected: 'YArtist/yande.re 700 Character Group UnknownTag YArtist.png',
  },
  {
    name: 'Y 缺失、P/D 可用：图片取 P，名称仍取 Y，标签取 D',
    statuses: { Y: 'unavailable_confirmed', D: 'available', P: 'available' },
    tagSource: 'D',
    imageSource: 'P',
    imageTags: dTags,
    names: allNames,
    artistName: 'YArtist',
    expected: 'YArtist/700 p0 YArtist.jpg',
  },
  {
    name: 'Y/P 缺失、D 可用，Y 名缺失：图片和标签取 D，标准名回退 D',
    statuses: { Y: 'unavailable_confirmed', D: 'available', P: 'unavailable_confirmed' },
    tagSource: 'D',
    imageSource: 'D',
    imageTags: dTags,
    names: { d: 'DArtist', p: 'PArtist' },
    artistName: 'DArtist',
    expected: 'DArtist/danbooru 700 DArtist DCharacter DGroup DUnknown.jpg',
  },
  {
    name: 'Y/D 缺失、P 可用，Y/D 名缺失：图片、标签和标准名均取 P',
    statuses: { Y: 'unavailable_confirmed', D: 'unavailable_confirmed', P: 'available' },
    tagSource: 'P',
    imageSource: 'P',
    imageTags: pTags,
    names: { p: 'PArtist' },
    artistName: 'PArtist',
    expected: 'PArtist/700 p0 PArtist.jpg',
  },
];

for (const scenario of scenarios) {
  test(`71 ${scenario.name}`, async (t) => {
    let resolver = null;
    const f = downloadIntegrationFixture(t, {
      resolveCard: (card) => resolver(card),
    });
    const { artist, priority, facts } = seedWork(f, scenario.statuses, { names: scenario.names });
    assert.equal(facts.source, scenario.tagSource, '标签来源按 Y>D>P 及有效源独立选择');
    assert.deepEqual(facts.tags, scenario.tagSource === 'Y' ? commonTags
      : scenario.tagSource === 'D' ? dTags : pTags);
    assert.equal(facts.types.GeneralTag ?? facts.types.DGeneral ?? facts.types.PGeneral, 'general');
    assert.ok(facts.tags.includes('UnknownTag') || facts.tags.includes('DUnknown') || facts.tags.includes('PUnknown'));

    resolver = createCardResolver({
      cardOf: () => ({
        artistId: artist,
        sources: Object.entries(scenario.statuses).map(([source, status]) => ({
          source, sourcePid: '700', status,
        })),
        tags: facts.tags,
        tagTypes: facts.types,
        tagSource: facts.source,
      }),
      priority,
      session: () => ({ cookies: 'synthetic' }),
      clients: clientsFor({ Y: commonTags, D: dTags, P: pTags }),
      artistNameOf: (id) => archiveArtistName(f.identityRepo, id),
      versionIdOf: () => null,
    });
    const resolved = await resolver({ workId: 700, pageKey: null });
    assert.equal(resolved.source, scenario.imageSource, '图片选择使用独立的 Y>P>D 次序');
    assert.deepEqual(resolved.tags, scenario.tagSource === 'Y' ? commonTags
      : scenario.tagSource === 'D' ? dTags : pTags, '标签不与图片源或低顺位来源混用');

    const result = await f.service.requestCard({ workId: 700, pageKey: null, tier: null });
    assert.equal(result.created, true);
    assert.equal(result.task.artist_id, artist);
    assert.equal(result.task.target_rel_path, scenario.expected,
      '实际下载命名入口必须衔接已裁决的可见标签、Ordinal、标准名和图片源');
    assert.equal(resolved.artistName, scenario.artistName, '文件内标准名始终使用 Y>D>P，不跟随图片源');
  });
}
