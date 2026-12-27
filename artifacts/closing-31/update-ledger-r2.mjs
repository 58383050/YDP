// CLOSING-31 整改 r2：按本轮改动回填 fill.json（F-01/F-03/F-07/F-08 相关 seq）。
import fs from 'node:fs';

function update(batch, seq, patch) {
  const file = `artifacts/${batch}/fill.json`;
  const data = JSON.parse(fs.readFileSync(file, 'utf8'));
  const row = data.rows[seq];
  if (!row) throw new Error(`missing ${batch}#${seq}`);
  Object.assign(row, patch);
  fs.writeFileSync(file, `${JSON.stringify(data, null, 2)}\n`, 'utf8');
  console.log(`${batch}#${seq} ${row.id}`);
}

update('B05', '5', {
  loc: 'src/web/waterfall/WaterfallPage.vue:363-380；src/web/waterfall/external-links.js:22-60；src/web/artist-panel/SourceButtons.vue:15-25；src/server/identity/input-resolve.js:184-204；src/server/identity/account-homepage.js:7-17；src/server/platform/profile.js:88-106',
  ev: 'tests/unit/waterfall/5-no-multi-url-export.test.mjs（无多图 URL 导出入口；保留单图下载与作品/标签外链）；tests/integration/artist-panel/461-verified-home-link.test.mjs（UID 识别写入已核实主页→面板 href 与绑定证据一致；现行 R275 cross_link 主页证据→面板直达，作品回链仍排除）；tests/integration/backup/762-manual-export-excludes.test.js（管理数据备份/导出保留）；node --test tests/unit/waterfall/5-no-multi-url-export.test.mjs tests/integration/artist-panel/461-verified-home-link.test.mjs → 7 passed，exit 0',
});

update('B05', '461', {
  ev: 'tests/unit/b05/461-source-button-states.test.mjs（461 hover 仅背景）；tests/integration/artist-panel/461-verified-home-link.test.mjs（已核实主页 href 全链；现行 R275 cross_link 主页证据同样直达）；tests/e2e/account-buttons-states.spec.js:51',
});

update('B11', '8', {
  loc: 'src/server/identity/account-homepage.js；src/server/platform/profile.js；src/server/artist-panel/query.js；src/web/artist-panel/SourceButtons.vue:15-25',
  ev: 'tests/unit/b11/8-no-popular-pool.test.mjs（无热门/池入口 + 保留已核实主页直达）；tests/integration/artist-panel/461-verified-home-link.test.mjs（UID 识别→面板已核实主页 href；现行 R275 cross_link 主页证据同样还原）',
});

update('B06', '80', {
  loc: 'src/server/image/format.js:357-374,397-405,427-447；src/server/image/jxl-decoder.js:8-47,49-98；src/server/main.js:57-66；src/server/download/size-admission.js:24；src/server/download/writer.js:93；src/server/preview/hd.js:91-139；src/server/cover/fetcher.js:101-139,253-266；src/server/similarity/comparator.js:97-110；src/server/library/naming.js:38；tools/check-jxl-decoder.mjs；package.json scripts.start/preflight:jxl',
  plan: 'JPEG/PNG/静态 WebP/静态 AVIF/静态 JXL 全链闭环；JXL 在 sharp 无 libjxl 时经 ffmpeg/libjxl 适配器解码，原字节保存/高清预览不经转码；npm start、preflight:jxl 与桌面入口（启动R275.bat → main.js）共用同一真实解码准入，缺失时不进入正常运行态。',
  ev: 'tests/integration/image/80-static-formats-chain.test.js（8 例：嗅探/原字节保存/高清预览/封面/相似度/APNG 与动画 JXL 排除/唯一格式权威/准入分类与解码结果单一表示）；tests/integration/image/80-static-jxl-chain.test.js（静态 JXL 全链；坏字节=download_undecodable 502；解码器缺失=decoder_unavailable；显式 R275_JXL_DECODER 在 System32 PATH 下通过）；tests/integration/image/80-desktop-entry-jxl.test.mjs（桌面入口缺失=非 0 退出且不发就绪地址；可用=就绪+HTTP 200）；tools/check-jxl-decoder.mjs（运行依赖预检）；node --test tests/integration/image/80-static-formats-chain.test.js tests/integration/image/80-static-jxl-chain.test.js tests/integration/image/80-desktop-entry-jxl.test.mjs → 13 passed，exit 0',
});

update('B07', '503', {
  loc: 'src/web/restore/RestoreGrid.vue:3；src/web/restore/RestoreCard.vue:4-12,42-45；src/server/cover/routes.js:22-30,44-56；src/server/restore/routes.js:14-35；src/server/http/routes.js:259-266',
  plan: 'B07 M3：补回清单主视图改缩略图卡片网格；封面只读缓存（localOnly=1），清单报告的可读变体（优先 thumb，其次 sample）即卡片请求的变体，缺图占位，不改缺图判定与勾选语义。',
  ev: 'tests/unit/migration/503-missing-card-grid.test.js；tests/integration/migration/503-cached-thumbnail-only.test.js（localOnly 只读；清单变体=卡片请求变体；瀑布流默认 thumb 写入→清单报告 thumb→同一参数只读命中）',
});

update('B10', '532', {
  loc: 'src/server/platform/ui-pref-catalog.js:45；src/web/shell/SettingsDrawer.vue:43-47；src/web/waterfall/display-prefs-api.js:4；src/web/waterfall/WaterfallPage.vue:33,382-386；src/web/waterfall/WaterfallMasonry.vue:24,51；src/web/waterfall/WaterfallCard.vue:62,151；src/web/waterfall/cover-api.js:4-9,28-44；src/server/platform/adapters/yandere.js:140-141；src/server/platform/adapters/danbooru.js:91-92；src/server/cover/fetcher.js:101-139,164-182,253-266；src/server/cover/cache.js:15-18；src/server/cover/generator.js:7-9；src/server/cover/routes.js:22-30',
  ev: 'tests/integration/settings/532-thumb-sample.test.mjs（4 例：偏好持久化/路由变体/真实 preview↔sample 资源切换与缓存分离/卡片与排程 variant 链路）；tests/integration/settings/532-display-prefs.test.mjs；tests/integration/platform/adapters.test.js（Y/D 适配器输出 previewUrl/sampleUrl）；tests/integration/migration/503-cached-thumbnail-only.test.js（默认 thumb 写入被补回清单同一变体读取，证明变体身份贯穿既有消费者）；tests/e2e/settings/532-display-prefs.spec.js',
});
