import test from 'node:test';
import assert from 'node:assert/strict';
import { downloadIntegrationFixture } from '../download/_fixture.js';
import { createAttributionRepository } from '../../../src/server/attribution/repository.js';
import { applyOwnerDecision, createAttributionFacts } from '../../../src/server/attribution/ownership.js';

test('479 可确认首位个人作者的社团合作作品回退个人目录，而不是社团目录', async (t) => {
  let facts;
  const fx = downloadIntegrationFixture(t, {
    archiveFolderOf: (card) => facts.archiveFolderOfCard(card),
    resolveCard: async () => ({
      artistId: 1,
      artistName: '首位画师',
      sourcePid: '9126',
      url: 'https://files.yande.re/image/9126.jpg',
    }),
  });
  const attribution = createAttributionRepository(fx.db);
  const artistId = fx.identityRepo.createArtist({ status: 'confirmed' });
  applyOwnerDecision(attribution, {
    pid: 2010,
    setYid: '9126',
    setMainArtist: artistId,
    addParticipants: [artistId],
  });
  facts = createAttributionFacts({
    attributionRepo: attribution,
    identityRepo: fx.identityRepo,
  });
  const card = { sources: [{ source: 'Y', sourcePid: '9126' }] };
  assert.equal(facts.archiveFolderOfCard(card), null, '有首位个人作者时不得把归档目标判成社团');

  const result = await fx.service.requestCard({
    workId: 9,
    sources: [{ source: 'Y', sourcePid: '9126' }],
  });
  assert.equal(result.accepted, true);
  assert.equal(result.task.target_rel_path.split('/')[0], '首位画师');
});

test('479 仅社团归属的纯社团作品仍落到唯一社团目录', async (t) => {
  let facts;
  const fx = downloadIntegrationFixture(t, {
    archiveFolderOf: (card) => facts.archiveFolderOfCard(card),
    resolveCard: async () => ({
      artistId: 1,
      artistName: '上传人',
      sourcePid: '9127',
      url: 'https://files.yande.re/image/9127.jpg',
    }),
  });
  const attribution = createAttributionRepository(fx.db);
  const society = fx.identityRepo.createSociety({
    name: '社团/一部',
    sourceUrl: null,
    evidence: [],
    status: 'confirmed',
  });
  applyOwnerDecision(attribution, { pid: 2011, setYid: '9127', setArchiveSociety: society.id });
  facts = createAttributionFacts({
    attributionRepo: attribution,
    identityRepo: fx.identityRepo,
  });
  assert.equal(facts.archiveFolderOfCard({ sources: [{ source: 'Y', sourcePid: '9127' }] }), '社团_一部');

  const result = await fx.service.requestCard({
    workId: 10,
    sources: [{ source: 'Y', sourcePid: '9127' }],
  });
  assert.equal(result.accepted, true);
  assert.equal(result.task.target_rel_path.split('/')[0], '社团_一部');
});
