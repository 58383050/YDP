import fs from 'node:fs';

const updates = {
  B05: {
    5: {
      loc: 'src/web/waterfall/WaterfallPage.vue:363-380；src/web/waterfall/external-links.js:22-60；src/web/artist-panel/SourceButtons.vue:15-25；src/server/identity/account-homepage.js:8-14',
      plan: '取消多图 URL 清单/批量复制导出；保留单图下载、作品/标签原站外链与已核实画师主页直达。B06/B07/B12 依赖段已交付。',
      ev: 'tests/unit/waterfall/5-no-multi-url-export.test.mjs（无多图 URL 导出入口；保留单图下载与作品/标签外链）；tests/integration/artist-panel/461-verified-home-link.test.mjs（已核实画师主页直达）；tests/integration/backup/762-manual-export-excludes.test.js（管理数据备份/导出保留）；node --test tests/unit/waterfall/5-no-multi-url-export.test.mjs tests/integration/artist-panel/461-verified-home-link.test.mjs → 5 passed，exit 0',
    },
    111: {
      loc: 'src/web/shell/PageInput.vue:4-31,105-118；src/web/shell/page-input-model.js；src/web/waterfall/page-navigation.js',
      plan: '页码输入与合法跳页；空/非法/超界/迟到响应/空视图均按 G118 语义处理，不改筛选、不清空已发布内容。',
      ev: 'tests/unit/b05/111-page-input.test.mjs（4 例：合法/非法/超界/迟到/空视图）；tests/e2e/shell/38-page-input.spec.js:67,86（浏览器同断言，历史证据）',
    },
    112: {
      loc: 'src/server/waterfall/paging.js:6-20；src/server/waterfall/snapshot.js:24-95；src/web/waterfall/WaterfallPage.vue:91-104；src/web/waterfall/WaterfallMasonry.vue:81-84',
      plan: '当前筛选后的稳定已发布序列按固定容量 40 连续切页；排除项不计页号、不形成空洞；超界夹到真实末页。',
      ev: 'tests/unit/b05/112-logical-paging.test.mjs（4 例：40 固定容量/无空洞/超界夹取/冻结视图 seek）；tests/e2e/shell/38-page-input.spec.js:48（浏览器同断言，历史证据）',
    },
    128: {
      loc: 'src/web/shell/theme-state.js:15-45；src/web/shell/theme.js:31-42；src/web/shell/tokens.json',
      plan: '重启恢复最近一次明确生效的亮/暗主题；只写既有 waterfall_theme 键，缺失/非法/失败才回退亮色。',
      ev: 'tests/unit/b05/128-theme-restart.test.mjs（3 例：深色恢复/亮色恢复/只写既有键）；tests/unit/web/theme-state.test.js:32,48',
    },
    456: {
      loc: 'src/web/shell/topbar-model.js:7-14；src/web/shell/TopBarActions.vue:7-19',
      plan: 'S04 仪表盘入口与下载任务入口相邻，中间不插入其他项；两项各自独立派发 action。',
      ev: 'tests/unit/b05/456-topbar-adjacent.test.mjs（相邻差 1、六项唯一、ACTIONS v-for）；tests/e2e/shell/topbar.spec.js:47-56',
    },
    461: {
      loc: 'src/web/artist-panel/SourceButtons.vue:15-25,293-295；src/web/shell/tokens.json accountButtons.hover',
      plan: '正常来源主页按钮 hover 只做主题适配的轻微背景高亮；不改尺寸/位置/边框，不打开主页。',
      ev: 'tests/unit/b05/461-source-button-states.test.mjs（461 hover 仅背景）；tests/integration/artist-panel/461-verified-home-link.test.mjs；tests/e2e/account-buttons-states.spec.js:51',
    },
    463: {
      loc: 'src/web/artist-panel/SourceButtons.vue:296-298；src/web/shell/tokens.json accountButtons.active',
      plan: '正常来源主页按钮按住期间背景比 hover 再深一档；松开恢复，不产生布局位移或自动确认。',
      ev: 'tests/unit/b05/461-source-button-states.test.mjs（463 active 更深一档）；tests/e2e/account-buttons-states.spec.js:70',
    },
    464: {
      loc: 'src/web/artist-panel/SourceButtons.vue:15-25,50-56；src/web/artist-panel/ArtistRow.vue:48',
      plan: '主页链接按钮不新增持续选中态；故障/待确认专用状态与既有画师选择保持。',
      ev: 'tests/unit/b05/461-source-button-states.test.mjs（464 无持续选中/故障色优先）；tests/e2e/account-buttons-states.spec.js:97',
    },
    521: {
      loc: 'src/web/main.js:43；src/web/shell/theme-state.js:15-44；src/web/App.vue:10-21；src/web/shell/TopBar.vue:150-161',
      plan: '首次无可靠偏好时默认亮色；已有明确选择时按 G135 恢复，不被首次默认覆盖。',
      ev: 'tests/unit/web/theme-state.test.js:24（521 首次无偏好=亮色）；tests/unit/b05/128-theme-restart.test.mjs（缺失/非法/失败回退亮色）；tests/e2e/shell/theme.spec.js:73',
    },
  },
  B06: {
    80: {
      loc: 'src/server/image/format.js:305-318,351-358,388-402,420-431；src/server/image/jxl-decoder.js:16-59；src/server/download/size-admission.js:24；src/server/download/writer.js:93；src/server/preview/hd.js:91-139；src/server/cover/fetcher.js:18-25,128-141,241-250；src/server/similarity/comparator.js:97-110；src/server/library/naming.js:38',
      plan: 'JPEG/PNG/静态 WebP/静态 AVIF/静态 JXL 全链闭环；JXL 在 sharp 无 libjxl 时经 ffmpeg 适配器解码，原字节保存/高清预览不经转码。',
      ev: 'tests/integration/image/80-static-formats-chain.test.js（7 例：嗅探/原字节保存/高清预览/封面/相似度/APNG 与动画 JXL 排除/唯一格式权威）；tests/integration/image/80-static-jxl-chain.test.js（静态 JXL 全链）；node --test tests/integration/image/80-static-formats-chain.test.js tests/integration/image/80-static-jxl-chain.test.js → 8 passed，exit 0',
    },
  },
  B10: {
    515: {
      loc: 'src/web/shell/settings-extension/SourcePrioritySection.vue:26-27,63-80,92-201；src/web/shell/settings-extension/ExtensionOverlay.vue:60-115；src/server/platform/priority.js:91',
      plan: '三套来源优先级先改草稿，只有「保存更改」成功才统一生效；取消恢复上次保存值；有未保存草稿离开时提醒，标签切换/关闭不静默提交或丢弃。',
      ev: 'tests/integration/settings/515-save-takes-effect.test.mjs:13（保存事务）；tests/unit/b10/515-priority-draft-guard.test.mjs（草稿/取消/离开提醒）；tests/unit/b10/515-leave-guard.test.mjs（4 例：切标签/关闭提醒、留下与继续）；tests/e2e/settings/515-guarded-history.spec.js:3',
    },
    532: {
      loc: 'src/server/platform/ui-pref-catalog.js:45；src/web/shell/SettingsDrawer.vue:43-47；src/web/waterfall/display-prefs-api.js:5；src/web/waterfall/WaterfallPage.vue:233；src/web/waterfall/WaterfallMasonry.vue:23,50；src/web/waterfall/WaterfallCard.vue:62,151；src/server/cover/fetcher.js:18-25；src/server/cover/generator.js:17-24,228-250；src/server/cover/routes.js:18-24',
      plan: '六项显示偏好经同一读面全局生效；isThumbSampleUrl 由抽屉开关控制，默认缩略图用小尺寸派生，开启后使用样本大图，所有来源共用同一封面生成器。',
      ev: 'tests/integration/settings/532-thumb-sample.test.mjs（4 例：偏好持久化/路由变体/缩放派生/卡片链路）；tests/integration/settings/532-display-prefs.test.mjs；tests/e2e/settings/532-display-prefs.spec.js',
    },
    533: {
      loc: 'src/web/shell/settings-extension/ExtensionOverlay.vue:11-40,60-115',
      plan: '最高层扩展设置以顶部横向一级标签切换账号管理、来源优先级、数据管理；切标签只改变可见分区，不自动执行写操作。',
      ev: 'tests/unit/b10/533-extension-tabs.test.mjs（3 例：三标签顺序/只切可见/键盘焦点）；tests/unit/b10/515-leave-guard.test.mjs（切标签先提醒、继续才切换）；tests/e2e/settings/533-extension-tabs.spec.js:3',
    },
  },
  B11: {
    8: {
      loc: 'src/server/identity/account-homepage.js；src/server/artist-panel/query.js；src/web/artist-panel/SourceButtons.vue:15-25',
      plan: '不提供来源站热门榜/作品池独立浏览入口，也不另作后台抓取来源；保留画师瀑布流、已管理作品卡片/详情、作品原站外链与已核实画师主页直达。',
      ev: 'tests/unit/b11/8-no-popular-pool.test.mjs（无热门/池入口 + 保留已核实主页直达）；tests/integration/artist-panel/461-verified-home-link.test.mjs',
    },
  },
};

for (const [batch, rows] of Object.entries(updates)) {
  const file = `artifacts/${batch}/fill.json`;
  const data = JSON.parse(fs.readFileSync(file, 'utf8'));
  for (const [seq, patch] of Object.entries(rows)) {
    const row = data.rows[seq];
    if (!row) throw new Error(`${batch} missing seq ${seq}`);
    Object.assign(row, patch, { status: '已实现' });
    delete row.depends;
  }
  fs.writeFileSync(file, `${JSON.stringify(data, null, 2)}\n`, 'utf8');
  console.log(`updated ${batch}: ${Object.keys(rows).join(',')}`);
}
