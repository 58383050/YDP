// B05 M4 e2e：标签展示面（seq 41/51/1040，B05-R3）＋ 详情外链（seq 2 乙段 / 5 / 6）。
// 口径：标签区沿用冻结原件详情工具条的既有展示位（.img_detail_tag），只读、原文恒显、
// 译名来自服务端只读表（未映射/取表失败只显原文）；标签/作品页/原站链接三个构造点各一处，
// 站点事实取 source_adapter.target_domain，内容回链取 origin_url——两个事实互不顶替。
import { test, expect } from '../fixtures/proof.js';
import { startWaterfallEnv, seedWaterfall } from '../fixtures/waterfall-env.js';

let env;
let ids;

test.beforeAll(async () => {
  env = await startWaterfallEnv();
  ids = await seedWaterfall(env); // 标签：touhou（有译名）／hakurei_reimu（有译名）／tag_0（无译名）
  const tagTypes = { touhou: 'copyright', hakurei_reimu: 'character', tag_0: 'circle' };
  env.db.prepare(
    `INSERT INTO work_meta (work_id, tags_json, meta_source, updated_at) VALUES (?, ?, 'Y', ?)
     ON CONFLICT(work_id) DO UPDATE SET tags_json = excluded.tags_json, meta_source = excluded.meta_source, updated_at = excluded.updated_at`,
  ).run(ids.workIds[0], JSON.stringify({ tags: Object.keys(tagTypes), types: tagTypes }), Date.now());
});

test.afterAll(async () => {
  await env.close();
});

async function openFirstPreview(page) {
  await page.addInitScript(() => {
    window.__opens = [];
    window.open = (...args) => {
      window.__opens.push(args);
      return null;
    };
  });
  await page.goto(env.baseUrl);
  await page.locator(`[data-testid="waterfall-item-${ids.workIds[0]}"]`).getByTestId('card-cover').click();
  await expect(page.getByTestId('preview-dialog')).toBeVisible();
  await expect(page.getByTestId('preview-tags')).toBeVisible();
}

test('41 保留原文：原文恒显，译名并列在同一展示位（不被译名覆盖）', async ({ page }) => {
  await openFirstPreview(page);

  await expect(page.getByTestId('preview-tag-touhou')).toHaveText('[ 版权 ] touhou [ 东方 ]');
  await expect(page.getByTestId('preview-tag-hakurei_reimu')).toHaveText('[ 角色 ] hakurei_reimu [ 博丽灵梦 ]');
  // 只读：标签区没有输入/编辑构件（只译标签，不提供编辑面）
  expect(await page.locator('[data-testid="preview-tags"] input, [data-testid="preview-tags"] textarea').count()).toBe(0);
});

test('41/B05-R3 未映射或取表失败只显原文：不伪造译名', async ({ page }) => {
  await openFirstPreview(page);
  await expect(page.getByTestId('preview-tag-tag_0')).toHaveText('[ 社团 ] tag_0');
});

test('41/B05-R3 选文不跳变：选中标签文本不被重渲染替换', async ({ page }) => {
  await openFirstPreview(page);
  const before = (await page.getByTestId('preview-tag-touhou').textContent()).trim();
  const selected = await page.getByTestId('preview-tag-touhou').evaluate((el) => {
    const range = document.createRange();
    range.selectNodeContents(el);
    const sel = window.getSelection();
    sel.removeAllRanges();
    sel.addRange(range);
    return sel.toString();
  });
  expect(selected.trim()).toBe(before);
  await page.waitForTimeout(300);
  expect((await page.getByTestId('preview-tag-touhou').textContent()).trim()).toBe(before);
});

// B05-R3/seq 41：预热（启动唯一一次取表）完成前不建立可交互根实例——迟到译表不会改写已选标签。
// 时序固定：挂起取表响应 → 交互边界尚未出现 → 释放响应 → 首帧即含译名 → 选中后文本与 Selection 不变。
test('41/B05-R3 迟到译表不改写已选文本：挂起取表→交互边界→释放响应', async ({ page }) => {
  let release;
  const gate = new Promise((resolve) => {
    release = resolve;
  });
  await page.route('**/api/waterfall/tag-cn', async (route) => {
    await gate;
    await route.continue();
  });
  await page.goto(env.baseUrl);
  // 预热未完成：卡片与预览都还不存在（不存在「先选原文、后到译文」的窗口）
  await expect(page.locator('[data-testid^="waterfall-item-"]')).toHaveCount(0);
  expect(await page.getByTestId('preview-dialog').count()).toBe(0);
  release();
  const item = page.locator(`[data-testid="waterfall-item-${ids.workIds[0]}"]`);
  await expect(item).toBeVisible();
  await item.getByTestId('card-cover').click();
  await expect(page.getByTestId('preview-tags')).toBeVisible();
  // 首帧即含译名（译表已在挂载前就位，不存在挂载后再换表）
  await expect(page.getByTestId('preview-tag-touhou')).toHaveText('[ 版权 ] touhou [ 东方 ]');
  const read = () =>
    page.getByTestId('preview-tag-touhou').evaluate((el) => {
      const range = document.createRange();
      range.selectNodeContents(el);
      const sel = window.getSelection();
      sel.removeAllRanges();
      sel.addRange(range);
      return { text: el.textContent.trim(), selected: sel.toString() };
    });
  const before = await read();
  expect(before).toEqual({ text: '[ 版权 ] touhou [ 东方 ]', selected: '[ 版权 ] touhou [ 东方 ]' });
  await page.waitForTimeout(300);
  const after = await page.getByTestId('preview-tag-touhou').evaluate((el) => ({
    text: el.textContent.trim(),
    selected: window.getSelection().toString(),
  }));
  expect(after).toEqual(before);
});

// B05-R3/seq 41 失败分支：取表失败不进入永久等待/永久不显示——页面可交互、原文如实显示、入口可用。
test('41/B05-R3 取表失败不永久等待：可交互、原文如实显示、标签入口可用', async ({ page }) => {
  await page.route('**/api/waterfall/tag-cn', (route) =>
    route.fulfill({ status: 500, contentType: 'application/json', body: '{}' }),
  );
  await page.addInitScript(() => {
    window.__opens = [];
    window.open = (...args) => {
      window.__opens.push(args);
      return null;
    };
  });
  await page.goto(env.baseUrl);
  const item = page.locator(`[data-testid="waterfall-item-${ids.workIds[0]}"]`);
  await expect(item).toBeVisible();
  await item.getByTestId('card-cover').click();
  await expect(page.getByTestId('preview-tags')).toBeVisible();
  await expect(page.getByTestId('preview-tag-touhou')).toHaveText('[ 版权 ] touhou'); // 不伪造译名
  await page.getByTestId('preview-tag-touhou').click();
  expect(await page.evaluate(() => window.__opens)).toEqual([
    ['https://yande.re/post?tags=touhou', '_blank', 'noopener'],
  ]);
});

test('51 无纠错词典：页面与接口都不提供纠错/自定义翻译写入面', async ({ page }) => {
  await openFirstPreview(page);
  const hay = `${await page.evaluate(() => document.body.innerText)}|${await page.evaluate(() =>
    [...document.querySelectorAll('[data-testid]')].map((el) => el.getAttribute('data-testid')).join('|'),
  )}`;
  for (const word of ['纠错', '词典', '翻译校正', '自定义翻译']) {
    expect(hay.toLowerCase().includes(word)).toBe(false);
  }
  const status = await page.evaluate(async () => {
    const r = await fetch('/api/ui-prefs/tag_correction_dict', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ value: {} }),
    });
    return r.status;
  });
  expect(status).toBe(404); // 白名单外键：如实拒绝
});

test('1040 标签展示位只在详情面：沿用原有位置/构件，卡片信息区仍不新增标签', async ({ page }) => {
  await openFirstPreview(page);
  expect(await page.locator('.img_detail_tag').count()).toBe(3); // 本卡三个标签，各一个展示位
  // 卡片信息区未新增标签内容：卡片 HTML 不含标签文本
  const cardHtml = await page
    .locator('[data-testid^="waterfall-item-"]')
    .first()
    .evaluate((el) => el.innerHTML);
  expect(cardHtml).not.toContain('touhou');
  expect(cardHtml).not.toContain('博丽灵梦');
});

test('B05-R3/seq 5 标签外链：点击标签走平台标签列表页（站点事实来自适配器登记）', async ({ page }) => {
  await openFirstPreview(page);
  await page.getByTestId('preview-tag-touhou').click();
  expect(await page.evaluate(() => window.__opens)).toEqual([
    ['https://yande.re/post?tags=touhou', '_blank', 'noopener'],
  ]);
  // 含空格/特殊字符的标签按 URI 组件转义（原件 tag 页同口径）
  await page.getByTestId('preview-tag-hakurei_reimu').click();
  expect(await page.evaluate(() => window.__opens)).toEqual([
    ['https://yande.re/post?tags=touhou', '_blank', 'noopener'],
    ['https://yande.re/post?tags=hakurei_reimu', '_blank', 'noopener'],
  ]);
});

test('seq 2 乙段/B05-R3 作品 ID 外链：Y 行走 /post/show/＋平台作品 ID', async ({ page }) => {
  await openFirstPreview(page);
  const postId = page.getByTestId('preview-post-id');
  await expect(postId).toHaveText('Y 100');
  await postId.click();
  expect(await page.evaluate(() => window.__opens)).toEqual([
    ['https://yande.re/post/show/100', '_blank', 'noopener'],
  ]);
});

test('seq 2 甲段 原站链接：内容回链原样打开（不按站点事实改写）', async ({ page }) => {
  await openFirstPreview(page);
  await expect(page.getByTestId('preview-source-work')).toHaveText('Yande.re');
  await page.getByTestId('preview-source-work').click();
  expect(await page.evaluate(() => window.__opens)).toEqual([
    ['https://yande.re/post/show/100', '_blank', 'noopener'],
  ]);
});

test('seq 6 无标签文本导出：详情标签区无导出/复制标签入口', async ({ page }) => {
  await openFirstPreview(page);
  const hay = await page.evaluate(() => document.body.innerText);
  for (const word of ['复制标签', '导出标签', '标签导出', '标签文本', '复制译文']) {
    expect(hay.includes(word)).toBe(false);
  }
});

test('5 R-15 opens a Pixiv tag in a new tab with an encoded path', async ({ page }) => {
  const pixiv = await startWaterfallEnv();
  try {
    const artistId = pixiv.seed.artist();
    const round = pixiv.seed.round();
    const tag = '極上の乳 / test';
    const workId = pixiv.seed.work({
      source: 'P', sourcePid: '9004', tags: { tags: [tag], types: { [tag]: 'character' } }, postedAt: 1700000000000,
      pages: [{ pageKey: 'p0', resolution: '800x600' }],
    });
    pixiv.seed.release({ roundId: round.id, artistId, source: 'P', workId });
    await page.addInitScript(() => {
      window.__opens = [];
      window.open = (...args) => { window.__opens.push(args); };
    });
    await page.goto(pixiv.baseUrl);
    await page.getByTestId(`waterfall-item-${workId}`).getByTestId('card-cover').click();
    await page.getByTestId(`preview-tag-${tag}`).click();
    expect(await page.evaluate(() => window.__opens)).toEqual([
      ['https://www.pixiv.net/tags/%E6%A5%B5%E4%B8%8A%E3%81%AE%E4%B9%B3%20%2F%20test/artworks', '_blank', 'noopener'],
    ]);
  } finally {
    await pixiv.close();
  }
});
