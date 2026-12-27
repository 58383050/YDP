import test from 'node:test';
import assert from 'node:assert/strict';
import { buildCards } from '../../../src/server/notifications/cards.js';
import { entryActionOf } from '../../../src/web/shell/notification-targets.js';
import { subjectOf, detailOf } from '../../../src/web/shell/notification-text.js';
import {
  applyCards, clearSolved, markVisibleRead, toggleGroup, unreadCardCount,
} from '../../../src/web/shell/notification-model.js';
import { loadSfc, renderSfc, byTestId, componentsOf, textOf, styleRules } from './_notification-sfc.js';

const tokens = { layout: { panelWidthPx: 500, appBarHeightPx: 48, autoCloseDelayMs: 400 } };
const props = { panel: { artists: [] }, subscribeSimilarity: () => {} };

function sidebar(ui, document) {
  const stub = (name) => ({ name, render: (h) => h('div') });
  return loadSfc('shell/NotificationSidebar.vue', {
    document,
    exceptionNewCard: () => null,
    requestPanelLocate: () => 0,
    tokens,
    applyCards,
    clearSolved,
    markVisibleRead,
    toggleGroup,
    unreadCardCount,
    createVisibilityTracker: () => null,
    fetchNotifications: () => new Promise(() => {}),
    getNotificationsUi: () => ui,
    selectedArtistIdsOf: () => [],
    getPanelUi: () => ({ viewingArtistId: null }),
    setNotificationsUi: (patch) => Object.assign(ui, patch),
    setRestorePanelOpen: () => {},
    NotificationUnit: stub('NotificationUnit'),
    ArchivePendingDialog: stub('ArchivePendingDialog'),
    BindingCandidateDialog: stub('BindingCandidateDialog'),
    ViewportEdge: stub('ViewportEdge'),
  });
}

const model = () => applyCards(
  { units: [] },
  buildCards({
    loginLapses: [{ platform: 'P', at: 1 }],
    pendingArchives: [{ id: 1 }],
    restorePending: [{ id: 2 }],
  }),
  { visibleKeys: [] },
);
const uiOf = (patch) => ({ expanded: false, model: model(), visibleKeys: [], revision: 0, ...patch });

test('1059 通知栏不因移出收起，只响应栏外点击', () => {
  const ui = uiOf({ expanded: true });
  const { tree, vm } = renderSfc(sidebar(ui), props);
  vm.tracker = { stop() {} };
  assert.equal(tree.data.on?.mouseleave, undefined);
  const child = {};
  vm.$el = { contains: target => target === child };
  vm.onDocumentClick({ target: child });
  assert.equal(ui.expanded, true);
  vm.onDocumentClick({ target: {} });
  assert.equal(ui.expanded, false);
});

test('1059 只消费展开时未处理的 Esc，模态优先，收起后让下一次 Esc 通过', () => {
  const ui = uiOf({ expanded: true });
  let modal = {};
  const { vm } = renderSfc(sidebar(ui, { querySelector: () => modal }), props);
  vm.tracker = { stop() {} };
  const press = (key, handled = false) => {
    const event = new Event('keydown', { cancelable: true });
    event.key = key;
    if (handled) event.preventDefault();
    vm.onDocumentKeydown(event);
    return event.defaultPrevented;
  };
  assert.equal(press('Escape'), false);
  modal = null;
  press('Escape', true);
  assert.equal(press('Enter'), false);
  assert.equal(ui.expanded, true);
  assert.equal(press('Escape'), true);
  assert.equal(ui.expanded, false);
  assert.equal(press('Escape'), false);
});

test('B08-1059 重要区与普通区同在一个滚动容器内，重要区在前', () => {
  const { tree } = renderSfc(sidebar(uiOf({ expanded: true })), props);
  const scrollers = byTestId(tree, 'notification-scroll');
  assert.equal(scrollers.length, 1);
  const zones = byTestId(scrollers[0], 'notification-zone');
  assert.deepEqual(zones.map((zone) => zone.data.attrs['data-zone']), ['important', 'normal']);
  assert.equal(componentsOf(scrollers[0], 'NotificationUnit').length, 3);
});

test('B08-1059 没有重要事项时不渲染重要区、不预留空白', () => {
  const only = applyCards({ units: [] }, buildCards({ restorePending: [{ id: 2 }] }), { visibleKeys: [] });
  const { tree } = renderSfc(sidebar(uiOf({ expanded: true, model: only })), props);
  assert.deepEqual(byTestId(tree, 'notification-zone').map((zone) => zone.data.attrs['data-zone']), ['normal']);
});

test('B08-1055 收起时把手显示按卡片计的未读数字；展开后改由卡片未读标记表达', () => {
  const closed = renderSfc(sidebar(uiOf()), props).tree;
  assert.equal(textOf(byTestId(closed, 'notification-unread-count')[0]).trim(), '3');
  assert.equal(byTestId(closed, 'notification-panel').length, 0);
  const opened = renderSfc(sidebar(uiOf({ expanded: true })), props).tree;
  assert.equal(byTestId(opened, 'notification-unread-count').length, 0);
  assert.equal(byTestId(opened, 'notification-panel').length, 1);
});

test('1059 分组标题整行开合，子项单独激活', () => {
  const cards = buildCards({ bindingCandidates: [{ id: 1 }, { id: 2 }] });
  const model = applyCards({ units: [] }, cards, { visibleKeys: [] });
  const options = loadSfc('shell/NotificationUnit.vue', { entryActionOf, subjectOf, detailOf });
  for (const { units: [unit] } of [model, toggleGroup(model, 'A04')]) {
    const { tree, vm } = renderSfc(options, { unit });
    const events = [];
    vm.$on('toggle', key => events.push(key));
    vm.$on('activate', action => events.push(action));
    const [head] = byTestId(tree, 'notification-main');
    assert.equal(head.tag, 'button');
    assert.equal(head.data.attrs['aria-expanded'], String(unit.open));
    assert.ok(textOf(head).includes(unit.label));
    assert.equal(byTestId(tree, 'notification-group-toggle').length, 0);
    head.data.on.click();
    assert.deepEqual(events, ['A04']);
    if (unit.open) {
      byTestId(tree, 'notification-row-main')[0].data.on.click();
      assert.deepEqual(events, ['A04', entryActionOf(unit.entries[0])]);
    }
  }
});

test('1059 共用滚动方向指令只让展开组头上滑贴顶，分区自然滚动', () => {
  const { tree, vm } = renderSfc(sidebar(uiOf({ expanded: true })), props);
  const [container] = byTestId(tree, 'notification-scroll');
  const directive = container.data.directives?.find(item => item.name === 'scroll-visibility');
  assert.ok(directive);
  vm.$refs.scroller = {};
  assert.equal(directive.value(), vm.$refs.scroller);
  const pinned = [];
  const files = ['shell/NotificationSidebar.vue', 'shell/NotificationUnit.vue', 'shell/notification.css'];
  for (const file of files) {
    for (const [selector, body] of styleRules(file)) {
      if (/sticky/.test(body)) pinned.push(selector);
      if (/position:\s*fixed/.test(body)) assert.match(selector, /^\.nf__(panel|handle)$/, `${file} ${selector}`);
      if (/\.nf__(scroll|zone)|\.nfu(?![\w-])/.test(selector)) {
        assert.doesNotMatch(body, /(^|;|\s)(height|max-height)\s*:|min-height:(?!\s*0\b)/, `${file} ${selector}`);
      }
    }
  }
  assert.deepEqual(pinned, ['.nf__scroll:not(.sv-hidden) .nfu__head--open']);
  const scroll = styleRules('shell/NotificationSidebar.vue').find(([selector]) => selector === '.nf__scroll');
  assert.match(scroll[1], /overflow-y:\s*auto/);
});
