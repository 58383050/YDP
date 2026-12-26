// CLOSING-31 整改 r3：按本轮改动回填 fill.json（F-01/F-03/F-07/F-08 相关 seq）。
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
  loc: 'src/web/waterfall/WaterfallPage.vue:363-380；src/web/waterfall/external-links.js:22-60；src/web/artist-panel/SourceButtons.vue:15-25；src/server/identity/input-resolve.js:184-204；src/server/identity/account-homepage.js:8-17；src/server/platform/profile.js:88-94；src/server/artist-panel/query.js:59；src/server/artist-panel/routes.js:26；src/server/http/routes.js:182-189',
  ev: 'tests/unit/waterfall/5-no-multi-url-export.test.mjs（无多图 URL 导出入口；保留单图下载与作品/标签外链）；tests/integration/artist-panel/461-verified-home-link.test.mjs（UID 识别写入已核实主页→面板 href 与绑定证据一致；现行 R275 cross_link 主页证据→面板直达，作品回链仍排除；F-01：错误主机/其他 UID/无平台 origin 均不成链接）；tests/integration/backup/762-manual-export-excludes.test.js（管理数据备份/导出保留）；node --test tests/unit/waterfall/5-no-multi-url-export.test.mjs tests/integration/artist-panel/461-verified-home-link.test.mjs → 8 passed，exit 0',
});

update('B05', '461', {
  ev: 'tests/unit/b05/461-source-button-states.test.mjs（461 hover 仅背景）；tests/integration/artist-panel/461-verified-home-link.test.mjs（已核实主页 href 全链；现行 R275 cross_link 主页证据同样直达；F-01 可信主机与 UID 边界正负例）；tests/e2e/account-buttons-states.spec.js:51',
});

update('B11', '8', {
  loc: 'src/server/identity/account-homepage.js；src/server/platform/profile.js；src/server/artist-panel/query.js；src/server/artist-panel/routes.js；src/web/artist-panel/SourceButtons.vue:15-25',
  ev: 'tests/unit/b11/8-no-popular-pool.test.mjs（无热门/池入口 + 保留已核实主页直达）；tests/integration/artist-panel/461-verified-home-link.test.mjs（UID 识别→面板已核实主页 href；现行 R275 cross_link 主页证据同样还原；F-01 错误主机不产出链接）',
});

update('B06', '80', {
  loc: 'src/server/image/format.js:306-317,363-385,404-411,434-450；src/server/image/jxl-decoder.js:6-47,49-88；src/server/main.js:57-66；src/server/download/size-admission.js:24；src/server/download/writer.js:93；src/server/preview/hd.js:91-139；src/server/cover/fetcher.js:101-139,253-266；src/server/similarity/comparator.js:97-110；src/server/library/naming.js:38；tools/check-jxl-decoder.mjs；package.json scripts.start/preflight:jxl；docs/jxl-runtime.md:12-21',
  plan: 'JPEG/PNG/静态 WebP/静态 AVIF/静态 JXL 全链闭环；JXL 在 sharp 无 libjxl 时经 ffmpeg/libjxl 适配器解码，原字节保存/高清预览不经转码；npm start、preflight:jxl 与桌面入口（启动R275.bat → main.js）共用同一真实解码准入，缺失时不进入正常运行态；npm start 不预跑预检，恢复模式在准入之前完成引导；文件入口一次分类供动图策略、能力选择、JXL 整读与流式装配消费。',
  ev: 'tests/integration/image/80-static-formats-chain.test.js（8 例：嗅探/原字节保存/高清预览/封面/相似度/APNG 与动画 JXL 排除/唯一格式权威/准入分类与解码结果单一表示）；tests/integration/image/80-static-jxl-chain.test.js（静态 JXL 全链；坏字节=download_undecodable 502；解码器缺失=decoder_unavailable；显式 R275_JXL_DECODER 在 System32 PATH 下通过）；tests/integration/image/80-desktop-entry-jxl.test.mjs（桌面入口缺失=非 0 退出且不发就绪地址；可用=就绪+HTTP 200；F-03 npm start 在解码器缺失时仍进入数据库恢复模式 /api/health=db_corrupt）；tests/integration/image/80-file-entry-single-pass.test.mjs（F-08 文件入口同一文件只打开一次、只嗅探一次头部；JXL 适配不重走分类）；tools/check-jxl-decoder.mjs（运行依赖预检）；node --test tests/integration/image/80-static-formats-chain.test.js tests/integration/image/80-static-jxl-chain.test.js tests/integration/image/80-desktop-entry-jxl.test.mjs tests/integration/image/80-file-entry-single-pass.test.mjs → 16 passed，exit 0',
});

update('B07', '503', {
  loc: 'src/web/restore/RestoreGrid.vue:3；src/web/restore/RestoreCard.vue:4-15,33-70；src/web/restore/restore-model.js:13-18；src/server/cover/routes.js:22-30,44-56；src/server/restore/routes.js:15-38；src/server/http/routes.js:267',
  plan: 'B07 M3：补回清单主视图改缩略图卡片网格；封面只读缓存（localOnly=1），清单按实际读出报告可读变体（thumb → sample 顺序），卡片按同一顺序逐档尝试，全部不可用才占位；不改缺图判定与勾选语义。',
  ev: 'tests/unit/migration/503-missing-card-grid.test.js（卡片按清单顺序尝试封面档的纯函数；无锁死占位字段）；tests/integration/migration/503-cached-thumbnail-only.test.js（localOnly 只读；清单变体=卡片请求变体；瀑布流默认 thumb 写入→清单报告 thumb→同一参数只读命中；F-07 损坏优先档不掩盖可读样本档；两档都可读时按默认顺序报告；两档都读不出才无图）',
});
