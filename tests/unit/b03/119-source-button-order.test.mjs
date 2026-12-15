import test from 'node:test';
import assert from 'node:assert/strict';
import Vue from 'vue/dist/vue.common.js';
import tokens from '../../../src/web/shell/tokens.json' with { type: 'json' };
import { loadB03Sfc } from './_sfc.mjs';
import { bindingSources } from '../../../src/server/platform/artist-sites.js';
import { uidMatchIds } from '../../../src/web/artist-panel/panel-model.js';

const Buttons = Vue.extend(loadB03Sfc('artist-panel/SourceButtons.vue', { tokens }));

function accountsFor(platforms) {
  const sites = bindingSources(platforms.map(key => key.toUpperCase()));
  return platforms.map((platform, id) => ({
    ...sites.find(site => site.platform === platform.toUpperCase()),
    id, platform, displayName: String(id), homepageUrl: 'https://example.org/' + id,
    health: { state: 'active', faults: [] },
  }));
}

test('119 real site badges sort by group, preserve same-platform numbering and address distinct UIDs', () => {
  const accounts = accountsFor(['S','R34','TUMBLR','TWITTER','PAWOO','SKEB','P','TWITTER','D','Y','G']);
  const row = new Buttons({ propsData: { accounts, mode: 'row' } });
  assert.deepEqual(row.visibleAccounts.map(item => item.label), ['P','Y','D','TW1','TW2','SK','PA','TU','G','R34','S']);
  const artists = accounts.map(account => ({artistId:account.id, accounts:[{...account,accountUid:'31'}]}));
  assert.deepEqual([...uidMatchIds(artists,'TW:31')],[3,7]);
  assert.deepEqual([...uidMatchIds(artists,'P:31')],[6]);
  assert.deepEqual([...uidMatchIds(artists,'R34:31')],[1]);
  assert.deepEqual([...uidMatchIds(artists,'g/31')],[10]);
});

test('119 画师行按 P/Y/D 展示，独立账号列表与输入保持读取顺序', () => {
  const accounts = accountsFor(['Y', 'P', 'D']);
  const row = new Buttons({ propsData: { accounts, mode: 'row' } });
  assert.deepEqual(row.visibleAccounts.map(a => a.label), ['P', 'Y', 'D']);
  assert.deepEqual(accounts.map(a => a.id), [0, 1, 2]);
  const list = new Buttons({ propsData: { accounts } });
  assert.deepEqual(list.visibleAccounts.map(a => a.label), ['0', '1', '2']);
});

test('119 交错账号按平台稳定分组，隐藏停用账号后编号和主页仍对应原身份', () => {
  const accounts = accountsFor(['d', 'p', 'y', 'P', 'D', 'Y']);
  accounts[2].health.state = 'disabled';
  const row = new Buttons({ propsData: { accounts, mode: 'row' } });
  assert.deepEqual(row.visibleAccounts.map(a => [a.label, a.id, a.homepageUrl]), [
    ['P1', 1, accounts[1].homepageUrl], ['P2', 3, accounts[3].homepageUrl],
    ['Y2', 5, accounts[5].homepageUrl],
    ['D1', 0, accounts[0].homepageUrl], ['D2', 4, accounts[4].homepageUrl],
  ]);
});
