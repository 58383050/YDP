// B05 M4 e2e：站内大图预览的打开/取图/关闭与缺席族（seq 690/691/694/699/700/43/48/57/75）。
// 预览内导航、键/轮前导门、四档缩放与旋转用例见 preview-keys.spec.js（单文件 20 KB 上限按功能拆分）。
// 口径来源：方案 §6 断言；原件预览段 :9464—:9568 与工具条 :9573—:9688 的行为基线。

import { test, expect } from '../fixtures/proof.js';
import { startWaterfallEnv, seedWaterfall, PNG_2PX } from '../fixtures/waterfall-env.js';

let env;
let ids;

test.beforeAll(async () => {
  env = await startWaterfallEnv();
  ids = await seedWaterfall(env, { linkLocalVersions: true, localOwned: 0 });
});

test.afterAll(async () => {
  await env.close();
});

async function openHome(page) {
  await page.goto(env.baseUrl);
  await expect(page.getByTestId('waterfall-page')).toBeVisible();
  await expect(page.locator('[data-testid^="waterfall-item-"]').first()).toBeVisible();
}

async function openPreview(page, workId = ids.workIds[0]) {
  await page.locator(`[data-testid="waterfall-item-${workId}"]`).getByTestId('card-cover').click();
  await expect(page.getByTestId('preview-dialog')).toBeVisible();
}

async function postIdText(page) {
  return (await page.getByTestId('preview-post-id').textContent()).trim();
}

async function bodyHay(page) {
  return page.evaluate(() => {
    const ids = [...document.querySelectorAll('[data-testid]')].map((el) => el.getAttribute('data-testid'));
    return `${document.body.innerText}\n${ids.join('|')}`.toLowerCase();
  });
}

test('690 点击封面在软件内部打开大图预览（不离开瀑布流页面）', async ({ page }) => {
  await openHome(page);
  const url = page.url();
  await openPreview(page);

  // 站内预览面：全屏对话框＋唯一图像位；地址不变（不是新页面/新窗口）
  expect(page.url()).toBe(url);
  await expect(page.getByTestId('preview-canvas')).toBeVisible();
  expect(await postIdText(page)).toBe('Y 100');
  await expect(page.getByTestId('preview-index')).toHaveCount(0);
});
test('691 后台取到原图后替换预览：占位消失、真实图像出现（本地已有原图优先）', async ({ page }) => {
  await openHome(page);
  await openPreview(page, ids.workIds[0]); // 第 0 张：盘上有真实 PNG

  await expect(page.getByTestId('preview-image')).toBeVisible();
  await expect(page.getByTestId('preview-image')).toHaveAttribute('src', /^blob:/);
  expect(await page.getByTestId('preview-placeholder').count()).toBe(0);
});
test('691 取图失败保持占位并给出如实原因（不渲染破图、不伪造成功）', async ({ page }) => {
  await openHome(page);
  await openPreview(page, ids.workIds[2]); // 无本地原图、离线适配器 → 404
  await expect(page.getByTestId('preview-notice')).toContainText('高清原图获取失败');
  expect(await page.getByTestId('preview-image').count()).toBe(0);
  await expect(page.getByTestId('preview-placeholder')).toBeVisible();
});
// S-07（整改 r5）：HTTP 200 但字节不可解码（PNG 前 24 B 仍可被嗅探为 PNG）——浏览器解码失败
// 也必须回占位、给既有失败文案，且该次临时 blob URL 当场回收。75 B 有效 2×2 PNG 作对照。
test('691 解码失败保持占位并给出如实原因（HTTP 200 但字节不可解码）', async ({ page }) => {
  await page.addInitScript((bytes) => {
    const previewUrls = new Set();
    window.__blob = { created: 0, revoked: 0 };
    const create = URL.createObjectURL.bind(URL);
    const revoke = URL.revokeObjectURL.bind(URL);
    URL.createObjectURL = (blob) => {
      const url = create(blob);
      if (blob.size === bytes) {
        previewUrls.add(url);
        window.__blob.created += 1;
      }
      return url;
    };
    URL.revokeObjectURL = (url) => {
      if (previewUrls.delete(url)) window.__blob.revoked += 1;
      return revoke(url);
    };
  }, 24);
  await page.route('**/api/preview/hd/**', async (route) => {
    await route.fulfill({ status: 200, contentType: 'image/png', body: PNG_2PX.subarray(0, 24) });
  });
  await openHome(page);
  await openPreview(page, ids.workIds[0]);

  await expect(page.getByTestId('preview-notice')).toContainText('高清原图获取失败，已保留占位');
  expect(await page.getByTestId('preview-image').count()).toBe(0);
  await expect(page.getByTestId('preview-placeholder')).toBeVisible();
  await expect.poll(() => page.evaluate(() => ({ ...window.__blob }))).toEqual({ created: 1, revoked: 1 });
  await page.unroute('**/api/preview/hd/**');
});
test('691 解码失败后切到有效图：恢复显示并清空提示', async ({ page }) => {
  const bad = PNG_2PX.subarray(0, 24);
  await page.route('**/api/preview/hd/**', async (route) => {
    const isBad = route.request().url().includes(`/api/preview/hd/${ids.workIds[0]}`);
    await route.fulfill({ status: 200, contentType: 'image/png', body: isBad ? bad : PNG_2PX });
  });
  await openHome(page);
  await openPreview(page, ids.workIds[0]);
  await expect(page.getByTestId('preview-notice')).toContainText('高清原图获取失败');

  await page.keyboard.press('ArrowRight'); // B：有效字节
  await expect(page.getByTestId('preview-image')).toBeVisible();
  await expect.poll(() => page.getByTestId('preview-image').evaluate((el) => el.naturalWidth)).toBe(2);
  expect(await page.getByTestId('preview-notice').count()).toBe(0);
  await page.unroute('**/api/preview/hd/**');
});
test('691 A→B→A 之后迟到的解码失败不提交（不写提示、不换图）', async ({ page }) => {
  const held = [];
  let holdNext = true;
  await page.route('**/api/preview/hd/**', async (route) => {
    if (holdNext && route.request().url().includes(`/api/preview/hd/${ids.workIds[0]}`)) {
      holdNext = false;
      held.push(route); // A1 挂起：稍后以不可解码字节迟到返回
      return;
    }
    await route.fulfill({ status: 200, contentType: 'image/png', body: PNG_2PX });
  });
  await openHome(page);
  await openPreview(page, ids.workIds[0]);
  await expect.poll(() => held.length).toBe(1);

  await page.keyboard.press('ArrowRight'); // → B（有效）
  await expect(page.getByTestId('preview-image')).toBeVisible();
  await page.getByTestId('preview-prev').click(); // → 回 A：A2 有效
  await expect.poll(() => page.getByTestId('preview-image').evaluate((el) => el.naturalWidth)).toBe(2);
  const srcAfterA2 = await page.getByTestId('preview-image').getAttribute('src');

  await held[0].fulfill({ status: 200, contentType: 'image/png', body: PNG_2PX.subarray(0, 24) });
  await page.waitForTimeout(400);
  expect(await page.getByTestId('preview-notice').count()).toBe(0);
  await expect(page.getByTestId('preview-image')).toHaveAttribute('src', srcAfterA2);
  await page.unroute('**/api/preview/hd/**');
});
test('691 关闭后迟到的解码失败不污染下一次打开', async ({ page }) => {
  let held = null;
  await page.route('**/api/preview/hd/**', async (route) => {
    if (held === null) {
      held = route; // 第一次（A1）挂起
      return;
    }
    await route.fulfill({ status: 200, contentType: 'image/png', body: PNG_2PX });
  });
  await openHome(page);
  await openPreview(page, ids.workIds[0]);
  await expect.poll(() => (held === null ? 0 : 1)).toBe(1);

  await page.getByTestId('preview-close').click();
  await expect(page.getByTestId('preview-dialog')).toHaveCount(0);
  await held.fulfill({ status: 200, contentType: 'image/png', body: PNG_2PX.subarray(0, 24) });
  await page.waitForTimeout(300);

  await openPreview(page, ids.workIds[0]); // 重开：A2 有效
  await expect(page.getByTestId('preview-image')).toBeVisible();
  await expect.poll(() => page.getByTestId('preview-image').evaluate((el) => el.naturalWidth)).toBe(2);
  expect(await page.getByTestId('preview-notice').count()).toBe(0);
  await page.unroute('**/api/preview/hd/**');
});
test('694 开启预取后打开预览即预取下一张（末张不预取）', async ({ page }) => {
  for (const [key, value] of [['waterfall_full_img_preload', true], ['waterfall_preload_num', 1]]) {
    const response = await page.request.put(`${env.baseUrl}/api/ui-prefs/${key}`, { data: { value } });
    expect(response.ok()).toBe(true);
  }
  await openHome(page);
  const prefetch = page.waitForRequest((req) => req.url().endsWith('/api/preview/prefetch') && req.method() === 'POST');
  await openPreview(page, ids.workIds[0]);
  const req = await prefetch;
  expect(req.postDataJSON()).toEqual({ workId: ids.workIds[1], pageKey: null });

  // 末张无下一张：关闭后重开末张，不应再发预取
  await page.getByTestId('preview-close').click();
  let prefetches = 0;
  page.on('request', (r) => {
    if (r.url().endsWith('/api/preview/prefetch')) prefetches += 1;
  });
  await openPreview(page, ids.workIds[ids.workIds.length - 1]);
  await page.waitForTimeout(400);
  expect(prefetches).toBe(0);
});
test('699 下载只作用于当前所看图片：不前进、不关闭、如实回执', async ({ page }) => {
  await openHome(page);
  await openPreview(page, ids.workIds[1]);
  const before = await postIdText(page);

  await page.getByTestId('preview-download').hover();
  await expect(page.getByTestId('preview-download-menu')).toBeVisible();
  await expect(page.getByTestId('preview-download-menu').getByRole('button')).toHaveText(['2', '3', '4', '5']);
  await page.route('**/api/download/request', route => route.fulfill({ json: { created: true } }));
  const request = page.waitForRequest('**/api/download/request');
  await page.getByTestId('preview-download-5').click();
  expect((await request).postDataJSON()).toMatchObject({ workId: ids.workIds[1], tier: 5, force: true });
  await expect(page.getByTestId('operation-notice')).toHaveText('开始下载');
  await expect(page.getByTestId('operation-notice')).toBeHidden({ timeout: 1800 });
  expect(await postIdText(page)).toBe(before);
  await expect(page.getByTestId('preview-dialog')).toBeVisible();
});
test('700 关闭后回到原浏览位置（不强制回顶、不强制定位最后预览图）', async ({ page }) => {
  await openHome(page);
  await page.mouse.wheel(0, 1200);
  await page.waitForTimeout(200);

  // 取视口内一张封面直接点（避免 Playwright 自动滚动改变被断言的位置）
  const point = await page.evaluate(() => {
    const covers = [...document.querySelectorAll('[data-testid="card-cover"]')];
    const el = covers.find((e) => {
      const r = e.getBoundingClientRect();
      return r.top > 80 && r.bottom < window.innerHeight - 80 && r.width > 0;
    });
    if (!el) return null;
    const r = el.getBoundingClientRect();
    return { x: r.x + r.width / 2, y: r.y + r.height / 2 };
  });
  expect(point).not.toBeNull();
  await page.mouse.click(point.x, point.y);
  await expect(page.getByTestId('preview-dialog')).toBeVisible();

  const before = await page.evaluate(() => window.scrollY);
  expect(before).toBeGreaterThan(0);

  await page.getByTestId('preview-close').click();
  await expect(page.getByTestId('preview-dialog')).toHaveCount(0);

  const after = await page.evaluate(() => window.scrollY);
  expect(Math.abs(after - before)).toBeLessThanOrEqual(2);
});
test('43 无独立多页模式：预览内只有一张图，无连续浏览面', async ({ page }) => {
  await openHome(page);
  await openPreview(page, ids.workIds[0]);
  await expect(page.getByTestId('preview-image')).toHaveCount(1);
  const hay = await bodyHay(page);
  for (const word of ['多页', '连续浏览', '同图页']) {
    expect(hay.includes(word)).toBe(false);
  }
});
test('48 无自动轮播：预览静置不自行换图', async ({ page }) => {
  await openHome(page);
  await openPreview(page, ids.workIds[0]);
  const before = await postIdText(page);
  await page.waitForTimeout(1500);
  expect(await postIdText(page)).toBe(before);
  const hay = await bodyHay(page);
  for (const word of ['轮播', '自动播放', 'slideshow']) {
    expect(hay.includes(word)).toBe(false);
  }
});
test('57 无图像复制：工具条不提供复制像素/剪贴板入口', async ({ page }) => {
  await openHome(page);
  await openPreview(page, ids.workIds[0]);
  const hay = await bodyHay(page);
  for (const word of ['复制图像', '复制图片', '复制像素', '复制到剪贴板']) {
    expect(hay.includes(word)).toBe(false);
  }
});
// 701-a（施工整改 r1 · F-1）：FitToPage 放大态切图不改缩放态（原件 showNextPost 不动 imgScaleState），
// 键/轮两个通道在切图后仍可继续导航——不再被 canNavigate 永久锁死。
test('75 重启不恢复未关闭预览；位置锚点仍按生产链回写', async ({ page }) => {
  await openHome(page);
  await openPreview(page, ids.workIds[0]);
  await page.reload();
  await expect(page.getByTestId('waterfall-page')).toBeVisible();
  expect(await page.locator('[data-testid="preview-dialog"], .v-dialog, .v-overlay--active').count()).toBe(0);
  const anchor = await page.evaluate(async () => (await fetch('/api/ui-prefs/waterfall_anchor')).json());
  expect(anchor.value).toBe(String(ids.workIds[0]));
});
test('691 旧请求失败不改变新图提示（切图后迟到拒绝被丢弃）', async ({ page }) => {
  const held = [];
  await page.route('**/api/preview/hd/**', async (route) => {
    if (route.request().url().includes(`/api/preview/hd/${ids.workIds[0]}`)) {
      held.push(route); // 挂起 A（慢请求），稍后再让它失败
      return;
    }
    await route.fulfill({ status: 200, contentType: 'image/png', body: PNG_2PX });
  });
  await openHome(page);
  await openPreview(page, ids.workIds[0]);
  await expect.poll(() => held.length).toBe(1);

  await page.keyboard.press('ArrowRight'); // 切到下一张：B 由路由即时给真图
  await expect(page.getByTestId('preview-image')).toBeVisible();

  await held[0].abort('failed'); // A 此时才失败
  await page.waitForTimeout(300);
  expect(await page.getByTestId('preview-notice').count()).toBe(0);
  await expect(page.getByTestId('preview-image')).toBeVisible();
  await page.unroute('**/api/preview/hd/**');
});

// S-04（整改 r2）：前导门恢复原件 debounce(fn,500,true) 语义——持续输入只放行首发，
// 每个后续事件重设静默窗口；静默 ≥500 ms 才重新武装。
test('691 关闭后迟到的成功不新建 blob URL', async ({ page }) => {
  await page.addInitScript(() => {
    window.__blobCount = 0;
    const create = URL.createObjectURL.bind(URL);
    URL.createObjectURL = (blob) => {
      window.__blobCount += 1;
      return create(blob);
    };
  });
  let held = null;
  await page.route('**/api/preview/hd/**', (route) => {
    held = route; // 关闭前一直挂着
  });
  await openHome(page);
  await openPreview(page, ids.workIds[0]);
  await expect.poll(() => (held === null ? 0 : 1)).toBe(1);

  const before = await page.evaluate(() => window.__blobCount);
  await page.getByTestId('preview-close').click();
  await expect(page.getByTestId('preview-dialog')).toHaveCount(0);

  await held.fulfill({ status: 200, contentType: 'image/png', body: PNG_2PX });
  await page.waitForTimeout(300);
  expect(await page.evaluate(() => window.__blobCount)).toBe(before);
  await page.unroute('**/api/preview/hd/**');
});

// S-04（整改 r3）：原件 debounce(fn,500,true) 包住整个 keyup 回调——无动作键（q）不导航，
// 但同样重设导航门的静默窗口；随后的导航键在窗口内不得放行。
test('691 A→B→A 往返：旧代请求的迟到结果被丢弃（不改提示、不替换图、不多建 URL）', async ({ page }) => {
  await page.addInitScript(() => {
    window.__blob = { created: 0, revoked: 0 };
    const create = URL.createObjectURL.bind(URL);
    const revoke = URL.revokeObjectURL.bind(URL);
    URL.createObjectURL = (blob) => {
      window.__blob.created += 1;
      return create(blob);
    };
    URL.revokeObjectURL = (url) => {
      window.__blob.revoked += 1;
      return revoke(url);
    };
  });

  const held = [];
  let holdNext = true;
  await page.route('**/api/preview/hd/**', async (route) => {
    if (holdNext && route.request().url().includes(`/api/preview/hd/${ids.workIds[0]}`)) {
      holdNext = false;
      held.push(route); // A 的这一代请求挂起，稍后按「迟到」处理
      return;
    }
    await route.fulfill({ status: 200, contentType: 'image/png', body: PNG_2PX });
  });

  // 1) 旧代迟到失败：A1 在途 → B 成功 → 回 A（A2 成功）→ A1 才拒绝
  await openHome(page);
  await openPreview(page, ids.workIds[0]);
  await expect.poll(() => held.length).toBe(1);
  await page.keyboard.press('ArrowRight'); // → B
  await expect(page.getByTestId('preview-image')).toBeVisible();
  await page.getByTestId('preview-prev').click(); // → 回 A：同一 card 实例，新一代请求
  await expect(page.getByTestId('preview-image')).toBeVisible();
  const srcAfterA2 = await page.getByTestId('preview-image').getAttribute('src');

  await held[0].abort('failed');
  await page.waitForTimeout(400);
  expect(await page.getByTestId('preview-notice').count()).toBe(0); // 旧代失败不写提示
  await expect(page.getByTestId('preview-image')).toHaveAttribute('src', srcAfterA2);

  // 2) 旧代迟到成功：关闭重开后同型往返，A3 在途 → B 成功 → 回 A（A4 成功）→ A3 才成功
  await page.getByTestId('preview-close').click();
  await expect(page.getByTestId('preview-dialog')).toHaveCount(0);
  await page.evaluate(() => {
    window.__blob.created = 0;
    window.__blob.revoked = 0;
  });
  holdNext = true;
  await openPreview(page, ids.workIds[0]);
  await expect.poll(() => held.length).toBe(2);
  await page.keyboard.press('ArrowRight'); // → B
  await expect(page.getByTestId('preview-image')).toBeVisible();
  await page.getByTestId('preview-prev').click(); // → 回 A（A4 成功）
  await expect(page.getByTestId('preview-image')).toBeVisible();

  const before = await page.evaluate(() => ({ ...window.__blob }));
  const srcBefore = await page.getByTestId('preview-image').getAttribute('src');
  expect(before.created).toBe(2); // B ＋ A4 各一个
  expect(before.created - before.revoked).toBe(1); // 只有当前这张未被回收

  await held[1].fulfill({ status: 200, contentType: 'image/png', body: PNG_2PX }); // A3 迟到成功
  await page.waitForTimeout(400);
  expect(await page.evaluate(() => ({ ...window.__blob }))).toEqual(before); // 不新建 URL（旧实现会 +1 且不 revoke）
  await expect(page.getByTestId('preview-image')).toHaveAttribute('src', srcBefore);
  await page.unroute('**/api/preview/hd/**');
});
