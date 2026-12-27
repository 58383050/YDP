const fs = require('fs');
const file = 'artifacts/closing-32/rows-update.json';
const rows = JSON.parse(fs.readFileSync(file, 'utf8'));

Object.assign(rows, {
  1006: {
    id: 'G-CAND-128',
    status: '已实现',
    loc: 'src/web/artist-panel/RowStatus.vue:7-20（主行状态按钮）；:36-38（ERROR_STATES 唯一出处）；:54-70（错误文字入口：无同报错可复用目标时如实提示，不跳泛化错误页）',
    plan: 'F13 的 B04「抓取失败」卡 target 恒为 null（notifications/cards.js N11：原件未要求处理入口的卡不可点击），行记录任务只带 crawl_task id、不带 F13 报错标识——不存在可复用的同一处理区。按 G-CAND-128 失效分支：错误文字仍是键盘可聚焦按钮，点击如实提示「该报错暂不可处理」，不拼猜 URL、不新增第二处理中心；非错误进度仍进 S04 同一任务详情；状态按钮颜色全部取主题变量，深色可读。',
    ev: 'tests/unit/b03/1006-error-button-f13.test.mjs（4 例：同报错无目标、无授权反例、进度深链、深色可读）',
  },
  188: {
    id: 'G-CAND-196',
    status: '已实现',
    loc: 'src/web/artist-panel/panel-model.js:108-147（异常模式 L02=B 最近新建待办优先排序）；src/web/artist-panel/exception-feed.js:57-75（成功读取后实时替换并上报真正新进入的画师）；src/web/shell/NotificationSidebar.vue:170-171,240-250（右侧普通区提示卡）',
    plan: '异常筛选开启时，后台新人工待办经 review-changed 触发重取，画师实时进入集合并按 L02=B 排序；不强制滚动、不切换当前画师。新增人数提示按 D017 放右侧通知栏普通区（G199 卡），左侧只更新真实列表/筛选/行内状态，不另弹提示。',
    ev: 'tests/unit/b03/188-exception-insert-notice.test.mjs（6 例：排序、实时插入、基线不报新增、只报真正新进入、非异常模式不提示、左侧无提示）',
  },
  191: {
    id: 'G-CAND-199',
    status: '已实现',
    loc: 'src/web/artist-panel/panel-model.js:74-80（newlyEnteredArtists：集合差去重）；src/web/artist-panel/exception-feed.js:65-71（建立基线后只报真正新进入）；src/web/shell/exception-notice.js:1-27（G199 卡：数字＝本批不同画师数）；src/server/notifications/zone-registry.js:22（普通区）',
    plan: '计数＝本次更新真正新进入异常集合的不同画师数：集合差天然去重；已在集合内的画师新增待办不计；同一新画师多条待办只算 1 人；同一主待办追加 404 历史不改变集合。该数不等于筛选内总人数或未读卡片数。',
    ev: 'tests/unit/b03/191-new-artist-count.test.mjs（6 例：差集去重、404 历史不计、卡在普通区、新批次替换并重新未读、重启不伪造、清理只清已解决）',
  },
  195: {
    id: 'G-CAND-203',
    status: '已实现',
    loc: 'src/web/shell/NotificationSidebar.vue:53-67,137-145,240-262,343-347（提示卡→名单→选定定位）；src/web/shell/notification-targets.js:12（exception-new 入口）；src/web/shell/store.js:21-23,228-250（批次与定位请求/回报）；src/web/artist-panel/ArtistPanel.vue:276-281（只滚动到选定画师并回报）',
    plan: '提示出现不自动跳转；点击后列出本批真实新进入的各画师供选择，选定才定位；不自动首位、不轮换；名单与该次新增事件绑定；已离开筛选或侧栏已收起时如实提示不可定位；取消只关闭选择过程，不改勾选/当前画师、不打开 F13。',
    ev: 'tests/unit/b03/195-click-locate-new.test.mjs（8 例：普通区、只展开不定位、选定才定位、不可定位提示、侧栏收起、取消、渲染、左侧只消费请求）',
  },
  473: {
    id: 'G-CAND-494',
    status: '已实现',
    loc: 'src/server/waterfall/repository.js:169-204（viewCards：主作者个人视图 vs 参与关联 association）；src/server/attribution/ownership.js:162-173（factsOf 读回主作者/参与者）；src/server/waterfall/domain.js:26-54（组合根注入）',
    plan: '可信主作者已定时作品只归主作者个人视图；其他已核实参与者只出指向同一作品的关联卡（association=true），不并入其个人作品列表；主作者不可信时不指定、旧行为不回归；同一作品身份只出一张、不重复计数。',
    ev: 'tests/integration/b03/473-main-author-view.test.mjs（4 例）',
  },
  479: {
    id: 'G-CAND-500',
    status: '已实现',
    loc: 'src/server/attribution/ownership.js:105-137（trustedSocietyAttribution/resolveArchiveTarget/societyWorksForArtist 同一谓词）；:162-184（createAttributionFacts）；src/server/download/domain.js:56,102（archiveFolderOf 生产注入）；src/server/waterfall/domain.js:26-54（societyPidsOf 注入）',
    plan: '可信社团归属作品只下载到唯一社团文件夹（不可信/未命名不猜测，沿用画师目录）；同一作品在参与画师视图仍可展示，两处引用同一作品身份，不在画师目录制造第二份。',
    ev: 'tests/integration/b03/479-society-archive.test.mjs（4 例）',
  },
  486: {
    id: 'G-CAND-507',
    status: '已实现',
    loc: 'src/server/waterfall/released-facts.js:36-50（争议 P 行标 disputed）；src/server/waterfall/display-source.js:8-21（isUsableSource 排除 disputed，展示/取件/预览同一谓词）；src/server/waterfall/repository.js:146',
    plan: '争议 P 关联不作为可信来源参与展示/取件：展示行回落到可用来源，争议 P 行与证据仍保留；真正纠正后同一读面恢复；不删除原 Y 作品、不误清其它独立来源。',
    ev: 'tests/integration/b03/486-disputed-p-source.test.mjs（3 例）',
  },
});

fs.writeFileSync(file, JSON.stringify(rows, null, 2) + '\n', 'utf8');
console.log('rows', Object.keys(rows).length);
