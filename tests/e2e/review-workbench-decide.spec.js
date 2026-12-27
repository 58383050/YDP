// M4 审核工作台 e2e（确认与批准、AI 闸门、来源链接与 UID，seq 473/491/496/497/518 相关）。
// 夹具＝m3-env 组合根同型装配（真实 API + 真库 + dist/web），
// 种子一律经真实端点建立（#2 受理/#4 结论/#6 建议），无一处直写库。
// UI 继承硬约束（2026-11-08 用户裁定）：样式值逐条对冻结原件 ydStyle（64 行）/customStyle（66 行），
// 断言以计算样式锁定；不新造设计语言。
// （自 review-workbench.spec.js 按交互面拆分，用例文本与断言逐字保留。）
import { test, expect, shot } from './fixtures/proof.js';
import { startM3Env, call } from './fixtures/m3-env.js';
import { seedReviewWorkbench } from './fixtures/workbench-seed.js';

let env;
let ids; // { owner: 受理事项 A id, link: 已确认事项 B id, issue: '70001', artistId: 种子画师 }

test.beforeAll(async () => {
  env = await startM3Env();
  ids = await seedReviewWorkbench(env);
});

test.afterAll(async () => {
  await env.close();
});

test('491 AI 闸门 UI：任务原文呈现、建议待闸门、批准/驳回动作与处理结果', async ({ page }, testInfo) => {
  // 种子：other_note 结论（490：备注转 AI 任务，任务原文即备注）→ 外部 AI 唯一写入面（#6）
  // 提交建议（纠错建议/作用范围/证据/不确定性）→ proposed 待人工闸门
  await call(env.baseUrl, `/api/review/items/${ids.owner}/decision`, {
    method: 'POST',
    body: { verdict: 'other_note', note: '帮核对该作者其他作品' },
  });
  // F-13：建议按「具体任务标识」写回该任务行（任务原文保持建立时的事实）。
  const list = await call(env.baseUrl, '/api/review/items');
  const taskId = list.body.items.find((entry) => entry.item.id === ids.owner).ai.id;
  await call(env.baseUrl, '/api/ai-proposals', {
    method: 'POST',
    body: { taskId, proposal: { suggestion: '解除 70001 错误关联', scope: '仅该 PID', evidence: '任务原文', uncertainty: '低' } },
  });
  await page.goto(`${env.baseUrl}#/review`);
  const first = page.getByTestId('review-item').first();
  await expect(first.getByTestId('evidence-ai-task')).toContainText('帮核对该作者其他作品'); // 任务原文
  await expect(first.getByTestId('evidence-ai-suggestion')).toContainText('解除 70001 错误关联');
  await expect(first.getByTestId('evidence-ai-status')).toContainText('待人工闸门');
  // 驳回（#7 reject）：建议拒绝、事项回待核（不自动写入）
  await first.getByTestId('evidence-ai-reject').click();
  await expect(first.getByTestId('evidence-ai-feedback')).toContainText('驳回');
  await expect(first.getByTestId('evidence-ai-status')).toContainText('已驳回');
  await shot(testInfo, page, 'AI-闸门');
});

test('493 Y/P 来源链接与作者 UID：真实来源域可点击链接、UID 逐条字段、缺失不可用不拼假链接', async ({ page }, testInfo) => {
  // 种子 C：平台不在册（q）＋ coop 缺 authorUid → 链接与 UID 均如实呈「不可用」（G-CAND-514 §3）。
  // 放在本文件末尾：不改变前序用例已断言的列表计数。
  const c = await call(env.baseUrl, '/api/review/items', {
    method: 'POST',
    body: {
      kind: 'work_owner_pending',
      subjectKey: '70004',
      evidence: [{ type: 'source', platform: 'q', sourceWorkId: 'zz' }, { type: 'coop' }],
    },
  });
  if (c.status !== 200) throw new Error(`seed unavailable-case failed: ${JSON.stringify(c.body)}`); // 种子失败即失败
  await page.goto(`${env.baseUrl}#/review`);
  const cardA = page.locator(`[data-item-id="${ids.owner}"]`);
  const cardC = page.locator(`[data-item-id="${c.body.item.id}"]`);
  // Y 来源：唯一可点击链接元素，href＝由 platform+sourceWorkId 真实字段拼出的真实作品页（精确断言，可失败）
  const link = cardA.getByTestId('evidence-source-link');
  await expect(link).toHaveCount(1);
  await expect(link).toHaveAttribute('href', 'https://yande.re/post/show/70001');
  // 作者 UID＝逐条记录字段单独呈现（不是拼在提示语里）
  await expect(cardA.getByTestId('evidence-author-uid')).toContainText('作者 UID：u-1');
  // 字段缺失：平台不在册 → 无链接、不可用态文本；coop 缺 UID → 作者 UID：不可用
  await expect(cardC.getByTestId('evidence-source-link')).toHaveCount(0);
  await expect(cardC.getByTestId('evidence-source-unavailable')).toContainText('来源（不可用）');
  await expect(cardC.getByTestId('evidence-author-uid')).toContainText('作者 UID：不可用');
  await shot(testInfo, page, '来源链接与作者UID');
});

test('473/496 空确认拒绝（UI）：缺主作者的确认 → 服务端 400 missing_main_artist 如实反馈，不虚假结项', async ({ page }, testInfo) => {
  const d = await call(env.baseUrl, '/api/review/items', { method: 'POST', body: { kind: 'work_owner_pending', subjectKey: '70005' } });
  if (d.status !== 200) throw new Error(`seed failed: ${JSON.stringify(d.body)}`);
  await page.goto(`${env.baseUrl}#/review`);
  const card = page.locator(`[data-item-id="${d.body.item.id}"]`);
  await card.getByTestId('review-verdict').selectOption('confirm'); // 不填任何参数
  await expect(card.getByTestId('review-item-feedback')).toContainText('missing_main_artist');
  await expect(card.getByTestId('review-item-status')).toContainText('待核'); // 不虚假结项
  await shot(testInfo, page, '空确认拒绝');
});

test('473/496 真实参数提交（UI）：主作者+参与者确认 → resolved、归属建立', async ({ page }, testInfo) => {
  const d = await call(env.baseUrl, '/api/review/items', { method: 'POST', body: { kind: 'work_owner_pending', subjectKey: '70006', evidence: [{ type: 'source', sourceId: 'y:70006' }] } });
  if (d.status !== 200) throw new Error(`seed failed: ${JSON.stringify(d.body)}`);
  const other = env.identityRepo.createArtist({ status: 'confirmed' });
  await page.goto(`${env.baseUrl}#/review`);
  const card = page.locator(`[data-item-id="${d.body.item.id}"]`);
  await card.getByTestId('review-param-main-artist').fill(String(ids.artistId));
  await card.getByTestId('review-param-participants').fill(String(other));
  await card.getByTestId('review-verdict').selectOption('confirm');
  await expect(card.getByTestId('review-item-feedback')).toContainText('结论已保存');
  await expect(card.getByTestId('review-item-status')).toContainText('已解决');
  // 归属真实建立（服务端读面回查，可失败断言）
  const view = await call(env.baseUrl, '/api/review/items?subject=70006');
  if (view.body.items[0].item.status !== 'resolved') throw new Error('confirm did not resolve');
  await shot(testInfo, page, '真实参数确认');
});

test('497/G518 批准预览（UI）：源/目标路径、身份、依据、风险与批准范围可见', async ({ page }, testInfo) => {
  const d = await call(env.baseUrl, '/api/review/items', {
    method: 'POST',
    body: {
      kind: 'file_repair',
      subjectKey: 'plan-e2e-1',
      payload: {
        corrections: [{
          sourceRelPath: '画师甲/a.jpg',
          targetRelPath: '画师乙/a.jpg',
          workIdentity: '70001',
          originalBasis: '旧目录名',
          correctBasis: '核实结论#1',
        }],
      },
    },
  });
  if (d.status !== 200) throw new Error(`seed failed: ${JSON.stringify(d.body)}`);
  await page.goto(`${env.baseUrl}#/review`);
  const card = page.locator(`[data-item-id="${d.body.item.id}"]`);
  await expect(card.getByTestId('evidence-repair-plan')).toBeVisible();
  await expect(card.getByTestId('evidence-repair-scope')).toContainText('批准范围'); // 批准范围明确
  // G518：批准面板展示与载荷同一份清单摘要（用户所见即所批）
  await expect(card.getByTestId('evidence-repair-digest')).toContainText(/清单摘要：[0-9a-f]{64}/);
  const row = card.getByTestId('evidence-repair-row');
  await expect(row).toContainText('画师甲/a.jpg'); // 源路径
  await expect(row).toContainText('画师乙/a.jpg'); // 目标路径
  await expect(row).toContainText('作品身份 70001'); // 作品身份
  await expect(row).toContainText('旧目录名');      // 归属依据
  await expect(row).toContainText('源文件缺失');    // 风险（临时图库无该文件，如实呈现）
  // 按界面所见摘要批准：载荷携带同一 digest，服务端校验一致后成立（G518）
  await card.getByTestId('review-verdict').selectOption('confirm');
  await expect(card.getByTestId('review-item-feedback')).toContainText('结论已保存');
  await expect(card.getByTestId('review-item-status')).toContainText('已解决');
  await shot(testInfo, page, '批准预览');
});
