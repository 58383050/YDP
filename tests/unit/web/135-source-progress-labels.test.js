// 135—142/203：来源进度读面的固定用词与组件呈现。
// 事实由服务端投影给出（null＝未知），本用例只验「键→用户用词」与页面字段同屏，
// 不另造第二套统计口径。
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  SOURCE_FIELDS, sourceDetailFields, sourceFieldText, uidStateText, pixivImpactText,
} from '../../../src/web/dashboard/source-labels.js';
import {
  initialSourceOpen, toggleSource, progressSourceAfterTaskSwitch, sourceAfterNewAnomaly,
} from '../../../src/web/dashboard/task-state.js';
import { loadSfc, renderSfc, byTestId, textOf } from './_notification-sfc.js';

const pSource = {
  key: 'P',
  main: true,
  checked: 8,
  retained: 5,
  candidates: 10,
  processed: 4,
  percent: 40,
  done: 'unfinished',
  aggregateState: 'all_404',
  reason: 'http_404',
  evidence: 'profile_all',
  checkedAt: 1700000000000,
  uidStates: [{ uid: '42', state: 'dead' }, { uid: '43', state: 'pending' }],
  validDetail: 1,
  basicDetail: 2,
  pageInfo: { complete: 4, total: 5 },
  hasAnomaly: false,
};

const ySource = {
  key: 'Y',
  main: true,
  checked: 3,
  retained: 2,
  cursor: '9001',
  boundary: '9003',
  candidates: null,
  processed: null,
  done: 'finished',
  aggregateState: 'ok',
  reason: null,
  evidence: null,
  checkedAt: null,
  uidStates: [],
  hasAnomaly: false,
};

function progress(sources, expandedKey = 'P') {
  const stub = (name) => ({ name, render: (h) => h('div') });
  return loadSfc('dashboard/TaskSourceProgress.vue', {
    OtherSourcesGroup: stub('OtherSourcesGroup'),
    scrollVisibility: {},
    createOtherGroupOpen: () => ({
      data: () => ({ otherOpen: false }),
      methods: { toggleOther() {} },
    }),
    createMainSourceOpen: () => ({ data: () => ({ expandedKey }) }),
    initialSourceOpen,
    toggleSource,
    progressSourceAfterTaskSwitch,
    sourceAfterNewAnomaly,
    sourceDetailFields,
    SOURCE_LABELS: { Y: 'Yande.re', P: 'Pixiv', D: 'Danbooru' },
    SOURCE_ID_LABEL: { Y: 'YID', P: 'PID', D: 'DID' },
    SOURCE_ANOMALY: '当前异常',
    SOURCE_FIELDS,
    SOURCE_UID_STATES: '逐 UID 访问状态',
    sourceFieldText,
    uidStateText,
    pixivImpactText,
  });
}

test('135—142/203 枚举键只经 source-labels.js 映射为固定用词，未知不填 0', () => {
  assert.equal(sourceFieldText('done', 'finished'), '遍历结束');
  assert.equal(sourceFieldText('done', 'unfinished'), '未结束');
  assert.equal(sourceFieldText('done', null), '当前未知');
  assert.equal(sourceFieldText('aggregateState', 'all_404'), '列表接口全 404');
  assert.equal(sourceFieldText('reason', 'http_404'), '列表接口返回 404');
  assert.equal(sourceFieldText('evidence', 'profile_all'), 'Pixiv profile/all 列表接口');
  assert.match(sourceFieldText('checkedAt', 1700000000000), /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}$/);
  assert.equal(sourceFieldText('percent', 40), '40%');
  assert.equal(sourceFieldText('percent', null), '当前未知');
  assert.equal(sourceFieldText('pageInfo', { complete: 4, total: 5 }), '4/5');
  assert.equal(sourceFieldText('pageInfo', null), '当前未知');
  assert.equal(uidStateText([{ uid: '42', state: 'dead' }]), 'UID 42 · 列表 404');
  assert.equal(uidStateText([]), '当前未知');
  assert.match(pixivImpactText('all_404'), /不等于账号注销/);
});

test('135—142/203 P 字段同屏：候选进度、聚合状态/原因/证据/核对时间、逐 UID 三态、基本详情与逐页 4/5', () => {
  const { tree } = renderSfc(progress([ySource, pSource]), { sources: [ySource, pSource], taskId: 1 });
  const value = (key) => textOf(byTestId(tree, `task-source-value-${key}`)[0]).trim();
  assert.equal(value('candidates'), '10');
  assert.equal(value('processed'), '4');
  assert.equal(value('percent'), '40%');
  assert.equal(value('done'), '未结束');
  assert.equal(value('aggregateState'), '列表接口全 404');
  assert.equal(value('reason'), '列表接口返回 404');
  assert.equal(value('evidence'), 'Pixiv profile/all 列表接口');
  assert.match(value('checkedAt'), /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}$/);
  assert.equal(value('uidStates'), 'UID 42 · 列表 404 · UID 43 · 待确认');
  assert.equal(value('validDetail'), '1');
  assert.equal(value('basicDetail'), '2');
  assert.equal(value('pageInfo'), '4/5');
  assert.match(value('impact'), /不等于账号注销/);
});

test('135 Y 游标/边界与遍历状态同屏；Y 不显示 P 专属字段', () => {
  const { tree } = renderSfc(progress([ySource, pSource], 'Y'), { sources: [ySource, pSource], taskId: 1 });
  const value = (key) => textOf(byTestId(tree, `task-source-value-${key}`)[0]).trim();
  assert.equal(value('cursor'), '9001');
  assert.equal(value('boundary'), '9003');
  assert.equal(value('done'), '遍历结束');
  assert.equal(byTestId(tree, 'task-source-value-validDetail').length, 0);
  assert.equal(byTestId(tree, 'task-source-value-pageInfo').length, 0);
  assert.equal(byTestId(tree, 'task-source-value-impact').length, 0);
});

test('203 D013 逐件保留真实分子，无法核实时不填零', () => {
  const pidPages = [{ pid: '78', complete: 3, total: null }, { pid: '79', complete: null, total: null }];
  const sources = [{ ...pSource, pageInfo: null, pidPages }];
  const { tree } = renderSfc(progress(sources), { sources, taskId: 1 });
  const rows = byTestId(tree, 'task-pid-pages').map(textOf);
  assert.match(rows[0], /78.*已确认3张／总数未知/s);
  assert.match(rows[1], /79.*当前未知/s);
  assert.equal(sourceFieldText('pageInfo', { complete: 0, total: null }), '已确认0张／总数未知');
});
