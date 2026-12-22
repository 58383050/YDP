// seq 474 / G-CAND-495（F17 社团与画师混合列表：选择 B）：经有证据确认的独立社团身份与个人画师
// 共享同一画师列表混排，社团条目必须有清楚、持续可见的社团类型标识；社团仅在其身份确有可信证据时
// 出现（不能凭示例「社团X」创建记录）；不合并成员或来源账号。
import test from 'node:test';
import assert from 'node:assert/strict';
import { attributionFixture } from '../../integration/attribution/_fixture.js';
import { registerArtist } from '../../../src/server/identity/binding.js';
import { appearsInPanel, createSociety, listForPanel } from '../../../src/server/identity/societies.js';
import { buildEntries } from '../../../src/web/artist-panel/panel-model.js';
import { loadB03Sfc, renderB03Sfc, byTestId, textOf } from './_sfc.mjs';

test('474 已确认且匹配本地画师才展示，未确认不出现', (t) => {
  const { identityRepo } = attributionFixture(t);
  // 证据门在唯一建档入口：无证据不建档（G-CAND-495「不能凭示例社团X创建记录」）
  assert.throws(
    () => createSociety(identityRepo, { name: '无证社团', evidence: [] }),
    (err) => err.status === 400 && err.message === 'no_evidence',
  );
  const confirmed = createSociety(identityRepo, {
    name: '有证社团',
    evidence: [{ kind: 'homepage_link', url: 'https://y.example.test/org' }],
  }).society;
  const pending = createSociety(identityRepo, { evidence: [{ kind: 'observed_tag' }] }).society;

  assert.equal(appearsInPanel(confirmed), true);
  assert.equal(appearsInPanel(pending), false);
  assert.deepEqual(listForPanel(identityRepo), []);
  const artistId = registerArtist(identityRepo);
  identityRepo.setCurrentName(artistId, confirmed.name, 'manual');
  assert.deepEqual(listForPanel(identityRepo), [
    { artistId, id: confirmed.id, type: 'society', name: '有证社团', sourceUrl: null },
  ]);
});

test('474 社团与个人画师同一列表混排：条目带 type 标识，不合并成员或来源账号', (t) => {
  const { identityRepo } = attributionFixture(t);
  const artist = registerArtist(identityRepo);
  identityRepo.setCurrentName(artist, '个人画师', 'manual');
  const society = createSociety(identityRepo, {
    name: '社团甲',
    evidence: [{ kind: 'homepage_link', url: 'https://y.example.test/org' }],
  }).society;

  const local = registerArtist(identityRepo);
  identityRepo.setCurrentName(local, society.name, 'manual');
  const rows = [
    { artistId: artist, name: '个人画师', nameRank: 1, accounts: [] },
    { artistId: local, name: society.name, nameRank: 2, selected: true, accounts: [] },
  ];
  const list = listForPanel(identityRepo);
  const entries = buildEntries(rows, list, 'ready', 'name');
  assert.deepEqual(entries.map(row => row.rowKey), [`a${artist}`, `a${local}`]);
  assert.equal(entries[1].societyId, society.id);
  assert.equal(entries[1].selected, true);
  assert.deepEqual(entries[1].accounts, []);
  assert.equal(buildEntries(rows.slice(0, 1), list, 'search', 'name').length, 1);
  assert.equal(buildEntries(rows.slice(1), list, 'exception', 'name')[0].societyId, society.id);
});

test('474 社团使用画师勾选与管理，短标签保留独立作品入口', () => {
  const options = () =>
    loadB03Sfc('artist-panel/ArtistRow.vue', {
      SourceButtons: { name: 'SourceButtons' },
      RowStatus: { name: 'RowStatus' },
      NameHistory: { name: 'NameHistory' },
      ERROR_STATES: ['failed', 'retry_failed'],
      formatNewSiteBadge: () => '',
    });
  const { vm, tree } = renderB03Sfc(options(), {
    entry: { type: 'artist', artistId: 7, societyId: 3, rowKey: 'a7', name: '团甲', accounts: [] },
  });
  assert.match(textOf(tree), /社团/);
  assert.equal(byTestId(tree, 'artist-select-a7').length, 1);
  assert.equal(byTestId(tree, 'manage-a7').length, 1);
  const [button] = byTestId(tree, 'society-name-a7');
  const events = [];
  vm.$on('society', payload => events.push(payload));
  button.data.on.click();
  assert.deepEqual(events, [{ societyId: 3 }]);
});
