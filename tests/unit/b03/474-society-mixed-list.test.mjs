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

test('474 社团出现条件只有一个谓词：已确认且有可信证据；未确认不出现', (t) => {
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
  assert.deepEqual(listForPanel(identityRepo), [
    { id: confirmed.id, type: 'society', name: '有证社团', sourceUrl: null },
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

  const artistRows = [{ artistId: artist, name: '个人画师', nameRank: 2, accounts: [] }];
  const entries = buildEntries(artistRows, listForPanel(identityRepo), 'search', 'name');
  assert.deepEqual(entries.map((row) => row.type), ['artist', 'society']);
  assert.deepEqual(entries.map((row) => row.rowKey), [`a${artist}`, `s${society.id}`]);
  const societyRow = entries.find((row) => row.type === 'society');
  assert.equal(societyRow.name, '社团甲');
  assert.equal(societyRow.accounts, undefined, '社团条目不携带成员/来源账号');
  // 异常筛选模式不把社团拉进来（社团不是待处理异常对象；画师行由侧栏先按异常集合过滤）
  assert.equal(
    buildEntries(artistRows, listForPanel(identityRepo), 'exception', 'name').some((row) => row.type === 'society'),
    false,
  );
});

test('474 社团行持续显示社团类型标识，且不显示勾选/状态/账号按钮', () => {
  const options = () =>
    loadB03Sfc('artist-panel/ArtistRow.vue', {
      SourceButtons: { name: 'SourceButtons' },
      RowStatus: { name: 'RowStatus' },
      NameHistory: { name: 'NameHistory' },
      ERROR_STATES: ['failed', 'retry_failed'],
    });
  const { tree } = renderB03Sfc(options(), {
    entry: { type: 'society', id: 3, rowKey: 's3', name: '社团甲', accounts: [] },
  });
  const [label] = byTestId(tree, 'artist-row-s3');
  assert.equal(label.data.attrs['data-kind'], 'society');
  assert.match(textOf(tree), /社团/);
  assert.equal(byTestId(tree, 'artist-select-s3').length, 0, '社团行无勾选框');
  assert.equal(byTestId(tree, 'row-status').length, 0, '社团行无任务状态');
  assert.equal(byTestId(tree, 'account-buttons').length, 0, '社团行无账号按钮');
  assert.equal(byTestId(tree, 'manage-s3').length, 0, '社团行无来源管理入口');
});

test('474/F-04 社团行名称是独立社团作品视图入口：点击只切浏览范围', () => {
  const options = () =>
    loadB03Sfc('artist-panel/ArtistRow.vue', {
      SourceButtons: { name: 'SourceButtons' },
      RowStatus: { name: 'RowStatus' },
      NameHistory: { name: 'NameHistory' },
      ERROR_STATES: ['failed', 'retry_failed'],
    });
  const { vm, tree } = renderB03Sfc(options(), {
    entry: { type: 'society', id: 3, rowKey: 's3', name: '社团甲', accounts: [] },
  });
  const [button] = byTestId(tree, 'society-name-s3');
  assert.ok(button, '社团名本身是可点击入口');
  const events = [];
  vm.$on('society', (payload) => events.push(payload));
  button.data.on.click();
  assert.deepEqual(events, [{ societyId: 3 }]);
});
