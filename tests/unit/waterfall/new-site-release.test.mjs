import { test } from 'node:test';
import assert from 'node:assert/strict';
import { applyBoundary } from '../../../src/server/waterfall/filter.js';
import { applyNewSiteFilter } from '../../../src/server/waterfall/new-site-filter.js';
import { viewQuery } from '../../../src/web/waterfall/request-query.js';
import {
  formatNewSiteBadge,
  hasPendingNewSiteForScope,
  summarizeScopeNewSite,
} from '../../../src/web/waterfall/new-site-api.js';
import { filterRows } from '../../../src/web/artist-panel/panel-model.js';
import { createStreamHandlers } from '../../../src/web/shell/stream-wiring.js';

const makeCard = (workId, extra = {}) => ({
  workId,
  artistId: 1,
  pageKey: null,
  displaySource: 'Y',
  sources: [{ source: 'Y' }],
  tags: [],
  versions: [{ source: 'Y', resolution: { width: 2000, height: 1500 } }],
  owned: null,
  present: null,
  initialSite: 0,
  firstReleasedAt: null,
  imageEvidence: { keys: [], saved: false },
  ...extra,
});

test('applyBoundary: 豁免 localOriginal 同簇原图与标记点后释放的新站老图，仍过滤常规旧图与重设后的新站图', () => {
  const markerOf = (artistId, source) =>
    artistId === 1 && source === 'Y' ? { artistId: 1, platform: 'Y', boundaryWorkId: 10, updatedAt: 1000 } : null;
  const dates = { 10: 500, 11: 200, 12: 200, 13: 200, 14: 200 };
  const postedAtOfSource = ({ workId }) => dates[workId] ?? null;

  const localOrig = makeCard(11, { owned: 1, present: 1, localOriginal: true });
  const newSiteDelayed = makeCard(12, { initialSite: 1, firstReleasedAt: 1500 });
  const newSiteBeforeReset = makeCard(13, { initialSite: 1, firstReleasedAt: 900 });
  const normalOld = makeCard(14, { initialSite: 0, firstReleasedAt: 1500 });

  const kept = applyBoundary([localOrig, newSiteDelayed, newSiteBeforeReset, normalOld], {
    markerOf,
    postedAtOfSource,
    recoveryOf: () => false,
  });
  assert.deepEqual(kept.map((c) => c.workId), [11, 12]);
});

test('applyNewSiteFilter: 完整相似簇闭包含已下载原图、穿透分辨率筛选、剔除无关图并遵守水位上限', () => {
  const newSeed = makeCard(101, {
    displaySource: 'TWITTER',
    sources: [{ source: 'TWITTER' }],
    initialSite: 1,
    firstReleasedAt: 2000,
    versions: [{ source: 'TWITTER', resolution: { width: 2000, height: 1500 } }],
  });
  const lowResOriginal = makeCard(102, {
    owned: 1,
    present: 1,
    initialSite: 0,
    versions: [{ source: 'Y', resolution: { width: 600, height: 400 } }],
    imageEvidence: { keys: ['ck-orig'], saved: true },
  });
  const oldPeer = makeCard(103, {
    initialSite: 0,
    versions: [{ source: 'Y', resolution: { width: 1800, height: 1200 } }],
  });
  const unrelatedOld = makeCard(104, {
    initialSite: 0,
    versions: [{ source: 'Y', resolution: { width: 2400, height: 1600 } }],
  });
  const unrelatedDownloaded = makeCard(105, {
    owned: 1,
    present: 1,
    initialSite: 0,
    versions: [{ source: 'Y', resolution: { width: 2400, height: 1600 } }],
    imageEvidence: { keys: ['ck-other'], saved: true },
  });
  const futureNewSite = makeCard(106, {
    displaySource: 'TWITTER',
    sources: [{ source: 'TWITTER' }],
    initialSite: 1,
    firstReleasedAt: 3000,
    versions: [{ source: 'TWITTER', resolution: { width: 2000, height: 1500 } }],
  });
  const ackedNewSite = makeCard(107, {
    displaySource: 'TWITTER',
    sources: [{ source: 'TWITTER' }],
    initialSite: 1,
    firstReleasedAt: 1000,
    versions: [{ source: 'TWITTER', resolution: { width: 2000, height: 1500 } }],
  });

  const blacklist = [newSeed, lowResOriginal, oldPeer, unrelatedOld, unrelatedDownloaded, futureNewSite, ackedNewSite];
  // 模拟分辨率筛选（width >= 1500）移除了 lowResOriginal (600x400)
  const sourceAdmitted = blacklist.filter((c) => c.workId !== 102);
  const groups = [
    {
      id: 'c1',
      members: [
        { workId: 101, pageKey: null },
        { workId: 102, pageKey: null },
        { workId: 103, pageKey: null },
      ],
    },
    {
      id: 'c2',
      members: [
        { workId: 104, pageKey: null },
        { workId: 105, pageKey: null },
      ],
    },
  ];

  const kept = applyNewSiteFilter({
    blacklist,
    sourceAdmitted,
    strict: 'strict',
    groups,
    ackAtOf: () => 1500,
    maxReleasedAt: 2000,
  });

  assert.deepEqual(kept.map((c) => c.workId), [101, 102, 103]);
  assert.equal(kept.find((c) => c.workId === 102).localOriginal, true);
  assert.equal(kept.find((c) => c.workId === 101).localOriginal, undefined);
});

test('前端辅助函数: viewQuery、面板 new-site 筛选、作用域统计、徽标文案与 SSE 不污染通知栏', () => {
  assert.equal(viewQuery('strict', 7, null, true).get('newSiteOnly'), '1');
  assert.equal(viewQuery('strict', null, 5, true).get('newSiteOnly'), null);
  assert.equal(viewQuery('strict', 7, null, false).get('newSiteOnly'), null);

  const artists = [
    { artistId: 1, selected: true, newSiteWorks: { count: 3, maxReleasedAt: 2000, sources: ['TWITTER'] }, hasPendingNewSite: true },
    { artistId: 2, selected: true },
    { artistId: 3, selected: false, newSiteWorks: { count: 2, maxReleasedAt: 2500, sources: ['P', 'TWITTER'] } },
  ];
  assert.deepEqual(filterRows(artists, 'new-site', null, new Set()).map((r) => r.artistId), [1, 3]);
  assert.equal(formatNewSiteBadge(artists[0].newSiteWorks), 'TW +3');
  assert.equal(formatNewSiteBadge(artists[2].newSiteWorks), '新站 +2');
  assert.equal(
    summarizeScopeNewSite({ artists, viewingArtistId: null, viewingSocietyId: null }),
    null,
    '多画师勾选且无单画师视图时不将后台画师新站计数混入当前页横幅',
  );
  assert.deepEqual(summarizeScopeNewSite({ artists, viewingArtistId: 1, viewingSocietyId: null }), {
    count: 3,
    artistIds: [1],
    maxReleasedAt: 2000,
    sources: ['TWITTER'],
  });
  assert.deepEqual(
    summarizeScopeNewSite({ artists: [artists[0], artists[2]], viewingArtistId: null, viewingSocietyId: null }),
    {
      count: 3,
      artistIds: [1],
      maxReleasedAt: 2000,
      sources: ['TWITTER'],
    },
  );
  assert.equal(summarizeScopeNewSite({ artists, viewingArtistId: null, viewingSocietyId: 9 }), null);
  assert.equal(hasPendingNewSiteForScope({ artists, viewingArtistId: null }), true);
  assert.equal(hasPendingNewSiteForScope({ artists, viewingArtistId: 2 }), false);

  let refreshed = 0;
  let notified = 0;
  let simEvents = 0;
  const handlers = createStreamHandlers({
    session: { handleWaterfallEvent: () => { simEvents += 1; }, flush: () => {} },
    refresh: () => { refreshed += 1; },
    bumpReviewRevision: () => {},
    bumpCrawlRevision: () => {},
    bumpNotificationsRevision: () => { notified += 1; },
    onDownload: () => {},
    onSimilarityEvent: () => { simEvents += 1; },
  });
  handlers['waterfall-changed']({ data: JSON.stringify({ kind: 'new-site-released', artistIds: [1], releasedAt: 2000 }) });
  assert.equal(refreshed, 1);
  assert.equal(notified, 0);
  assert.equal(simEvents, 0);
});
