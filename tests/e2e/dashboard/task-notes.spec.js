// B04 M6 r1（M6F-B02/B03）：261 用户可读短标签 / 264 防误读四提示的可运行断言。
// 仅测 task-detail-notes 渲染文本，取 labels.js 导出的真实常量比对，不在测试内复制第二份文案。
// 与 task-page.spec.js（结构/交互）、task-scroll.spec.js（滚动/布局）同属任务页 UI 族，按功能边界独立成文件。
import { test, expect } from '../fixtures/proof.js';
import { installTaskRoutes, taskDetail } from './_task-payload.js';
import { TASK_TERMS, TASK_SHORT_NOTE, TECH_TERM_NOTE } from '../../../src/web/dashboard/labels.js';
// 261-09/10（SR-B02）：命名空间取用，使「映射不存在」在改前能独立判到该用例失败，
// 不牵连本文件其余既有断言（具名导入缺失会让整文件链接失败）。
import * as dashboardLabels from '../../../src/web/dashboard/labels.js';

const BASE = 'http://127.0.0.1:15199';

async function openTasksWithDetail(page) {
  await page.goto(`${BASE}/#/dashboard`);
  await expect(page.getByTestId('dashboard-page')).toBeVisible();
  await page.getByTestId('dashboard-tab-tasks').click();
  await expect(page.getByTestId('task-page')).toBeVisible();
  await page.getByTestId('task-row').first().click();
  await expect(page.getByTestId('task-detail-notes')).toBeVisible();
}

test.beforeEach(async ({ page }) => {
  await installTaskRoutes(page);
  await openTasksWithDetail(page);
});

// 261（M6F-B02）：五条用户可读短标签真实渲染于 task-detail-notes；四类失败各用自己的标签、不串位。
test('261 用户可读短标签：TASK_TERMS 六词在 notes 内真实渲染、四类失败标签互斥不串位', async ({ page }) => {
  const text = await page.getByTestId('task-detail-notes').innerText();
  for (const v of Object.values(TASK_TERMS)) {
    expect(text, `261 短标签「${v}」须真实渲染在 task-detail-notes`).toContain(v);
  }
  const failureLabels = ['timeout', 'rateLimited', 'cacheHit', 'coverDownloadFailed'].map((k) => TASK_TERMS[k]);
  expect(new Set(failureLabels).size, '261-09/10：四类失败各用自己的标签，不互相串位').toBe(4);
  for (const v of failureLabels) expect(text, `短标签「${v}」在场`).toContain(v);
  for (const k of ['timeout', 'rateLimited', 'cacheHit']) {
    expect(TASK_TERMS[k], `261-10：${k} 不得与 coverDownloadFailed 串位`).not.toBe(TASK_TERMS.coverDownloadFailed);
  }
  expect(text, '261：技术术语详细定义入口在场（避免只断容器存在）').toContain(TECH_TERM_NOTE);
});

// 264（M6F-B03）：四条防误读提示＋六词原样在场，取 labels.js 真实常量与渲染文本比对。
test('264 防误读四提示：TASK_SHORT_NOTE 四条与 TASK_TERMS 六词原样均在 notes 渲染', async ({ page }) => {
  const text = await page.getByTestId('task-detail-notes').innerText();
  const notes4 = Object.values(TASK_SHORT_NOTE);
  expect(notes4.length, '264-06：四条防误读提示').toBe(4);
  for (const v of notes4) expect(text, `264-06：防误读提示「${v}」不得因简化丢失`).toContain(v);
  const six = Object.values(TASK_TERMS);
  expect(six.length, '264-03：六词原样').toBe(6);
  for (const v of six) expect(text, `264-03：六词原样「${v}」在场`).toContain(v);
  expect(text, '264：技术术语详细定义入口在场').toContain(TECH_TERM_NOTE);
});

// 261-09/261-10（SR-B02）：三类已实现真实失败事件各一条，时间线失败条目标签走唯一映射
// failureLabel(type)。只有封面获取失败显示「封面下载失败」；抓取收录/写盘各显自身真实类型，
// 三类互异不混报。类型由唯一写者 scheduler.failRetryable 的显式参数写入 detail.type，
// task-view.js 投影到顶层，不得按 reason 字符串正则猜类型。
// 本批无「原图下载」执行路径，不设 original 标签/分支（F04 不留不可达分支），
// failureLabel('original') 回落 TASK_UNKNOWN（未知＝未实现，不以标签冒充已实现，见 m6-fix-r3.md）。
test('261-09/261-10 三类真实失败按类型选标签：仅封面显示封面下载失败，抓取/写盘各显自身类型', async ({ page }) => {
  expect(typeof dashboardLabels.failureLabel, '261-09/10：真实错误类型→标签唯一映射须存在').toBe('function');
  expect(dashboardLabels.failureLabel('cover'), '261-09：封面获取失败才显示封面下载失败').toBe(TASK_TERMS.coverDownloadFailed);
  for (const type of ['save', 'crawl']) {
    expect(dashboardLabels.failureLabel(type), `261-10：${type} 不得混报封面标签`).not.toBe(TASK_TERMS.coverDownloadFailed);
  }
  // 261-10/F04：本批确无原图下载路径 → original 无生产写入方、不得保留 original 标签/分支。
  expect(dashboardLabels.failureLabel('original'), '261-10：原图下载未实现，failureLabel 返回未知').toBe(dashboardLabels.TASK_UNKNOWN);
  expect(dashboardLabels.failureLabel('original'), '261-10：原图下载不得冒充封面失败').not.toBe(TASK_TERMS.coverDownloadFailed);

  const detail = taskDetail(1);
  detail.events = [
    { id: 41, ts: 3000, kind: 'failure', chainId: null, type: 'cover', summary: 'cover-404', detail: { reason: 'cover-404', type: 'cover' }, source: 'Y' },
    { id: 42, ts: 2000, kind: 'failure', chainId: null, type: 'save', summary: 'disk-full', detail: { reason: 'disk-full', type: 'save' }, source: 'P' },
    { id: 44, ts: 1000, kind: 'failure', chainId: null, type: 'crawl', summary: 'fetch-timeout', detail: { reason: 'fetch-timeout', type: 'crawl' }, source: 'D' },
  ];
  await page.route('**/api/dashboard/tasks/1', (route) => route.fulfill({
    status: 200, contentType: 'application/json', body: JSON.stringify(detail),
  }));
  await page.goto(`${BASE}/#/dashboard`);
  await expect(page.getByTestId('dashboard-page')).toBeVisible();
  await page.getByTestId('dashboard-tab-tasks').click();
  await expect(page.getByTestId('task-page')).toBeVisible();
  await page.getByTestId('task-row').first().click();
  await expect(page.getByTestId('task-detail-notes')).toBeVisible();
  await page.getByTestId('task-group-head-failure').click();

  const labels = page.getByTestId('task-timeline-label');
  await expect(labels, '261-09/10：三条失败事件各渲染一个标签').toHaveCount(3);
  const texts = await labels.allTextContents();
  expect(texts[0], '261-09/10：仅封面失败显示封面下载失败').toBe(TASK_TERMS.coverDownloadFailed);
  for (let i = 1; i < 3; i += 1) {
    expect(texts[i], `261-10：第 ${i + 1} 类不得混报封面标签`).not.toBe(TASK_TERMS.coverDownloadFailed);
  }
  expect(new Set(texts).size, '261-10：三类标签互斥不串位').toBe(3);
  for (const [i, type] of ['cover', 'save', 'crawl'].entries()) {
    expect(texts[i], `261-09/10：${type} 显示自身真实类型（取 labels.js 唯一映射比对）`).toBe(dashboardLabels.failureLabel(type));
  }
  // 上一轮六词/四提示断言不回退：术语行仍在场。
  const notes = await page.getByTestId('task-detail-notes').innerText();
  for (const v of Object.values(TASK_TERMS)) expect(notes, `261-03/06/07：六词「${v}」仍在场`).toContain(v);
  for (const v of Object.values(TASK_SHORT_NOTE)) expect(notes, `264-06：四提示「${v}」仍在场`).toContain(v);
});
