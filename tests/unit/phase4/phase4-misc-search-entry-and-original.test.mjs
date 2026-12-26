// 第4阶段（用户 2026-12-19 裁决）：杂图反查的可见入口与页面事实。
// 规则原文：在瀑布流右上角功能区新增可见入口（初步顺序最左）；页面必须可查看被检索的原图、
// 有清晰可点击的画师主页入口，并为检索所得画师单设「导入到画师列表」按钮。
// 本文件只核对「入口存在与跳法正确、页面承载这些事实」的静态契约，不起浏览器、不触网。
// 拟定落点（阶段到达时按实际实现重新核对）：topbar-model.js / TopBar.vue / routes.js /
// MiscSearchPage.vue / MiscImageDetail.vue / MiscGroupPanel.vue / misc-search-api.js
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { ACTIONS } from '../../../src/web/shell/topbar-model.js';
import { parseHash } from '../../../src/web/shell/routes.js';

const WEB = new URL('../../../src/web/', import.meta.url);
const read = (rel) => fs.readFileSync(new URL(rel, WEB), 'utf8');

test('第4阶段 入口：顶栏右侧功能区首个位置是杂图反查，标签可读', () => {
  assert.equal(ACTIONS[0].id, 'misc-search', '初步顺序最左＝第一个动作');
  assert.match(ACTIONS[0].label, /反查|杂图/, '标签必须让用户看懂用途');
  assert.ok(ACTIONS[0].testid, '入口带稳定测试标识');
});

test('第4阶段 入口：顶栏把该动作跳到杂图页，而不是只改内部状态', () => {
  const topbar = read('shell/TopBar.vue');
  const branch = topbar.slice(topbar.indexOf('onAction(action)'), topbar.indexOf('toggleDashboard()'));
  assert.match(branch, /misc-search/, 'onAction 必须接住该动作');
  assert.match(branch, /location\.hash\s*=\s*['"]#\/misc-search['"]/, '跳目标必须是既有精确 hash 形态');
});

test('第4阶段 路由：杂图页是精确形态，带尾随路径或查询不猜测', () => {
  assert.deepEqual(parseHash('#/misc-search'), { page: 'misc-search' });
  assert.deepEqual(parseHash('#/misc-search/1'), { page: 'home' }, '不把未定的批次号写进 hash');
  assert.deepEqual(parseHash('#/misc-search?x=1'), { page: 'home' }, '带查询不猜测');
});

test('第4阶段 页面：杂图页可查看被检索的原图大图，不只给缩略图', () => {
  const detail = read('misc-search/MiscImageDetail.vue');
  assert.match(detail, /data-testid="misc-search-detail-original"/, '必须有原图大图承载点');
  assert.match(detail, /<img/, '原图以图片元素呈现');
  assert.doesNotMatch(detail, /only.?thumbnail|仅缩略图/, '不得只给缩略图冒充原图');
});

test('第4阶段 页面：画师主页入口清晰可点击，且指向检索所得画师', () => {
  const detail = read('misc-search/MiscImageDetail.vue');
  assert.match(detail, /data-testid="misc-search-detail-artist"/, '必须有画师主页入口');
  assert.match(detail, /<a\b[^>]*:href/, '画师主页是链接，不是纯文本');
  assert.match(detail, /target="_blank"/, '画师主页新窗口打开');
});

test('第4阶段 页面：检索所得画师有独立「导入到画师列表」按钮', () => {
  const group = read('misc-search/MiscGroupPanel.vue');
  const detail = read('misc-search/MiscImageDetail.vue');
  const page = read('misc-search/MiscSearchPage.vue');
  assert.match(group, /data-testid="misc-search-import-artist"/, '分组区带导入按钮');
  assert.match(detail, /data-testid="misc-search-import-artist"/, '详情也带导入入口');
  assert.match(page, /@import-artist|import-artist/, '页面接住导入上抛');
  assert.doesNotMatch(group, /data-testid="misc-search-view-artist"[^>]*$/m, '导入不是查看动作的别名');
});

test('第4阶段 接口：前端杂图 api 面含导入入口，且不新造注册端点', () => {
  const api = read('misc-search/misc-search-api.js');
  assert.match(api, /importArtist|import-artist/i, 'api 面必须有导入入口');
  assert.doesNotMatch(api, /INSERT INTO|registerArtist|createArtistFromMisc/, '不得新造注册实现');
  assert.doesNotMatch(api, /\/api\/misc-search\/artists/, '不得新造杂图域注册端点');
});