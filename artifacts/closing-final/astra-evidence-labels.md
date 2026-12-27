# B08 · seq 1046 · A04 账号关联依据

**未收口。工作区已补测试，候选修复仅在临时副本验证。** 派单 MUTATE 只列本测试与本报告。将 `src/web/shell/BindingCandidateDialog.vue` 单独交给 `tools/lib/scope.mjs` 的 judgeScope 检查，返回「无法推导归属」。需要明确把该组件纳入可写范围。未接触生产数据库，集成测试使用 `notificationEnv` 创建的临时 SQLite 库。

## 定位

- `src/web/shell/BindingCandidateDialog.vue:16` 直接输出 kind 和 url。第 58 行只取链接与作品字段，导致 folder_name 后无值。仅按 kind、url 分组还会合并不同文件夹名。
- `src/server/identity/artist-links.js:36`、`:73` 写入 name 或 tag，`src/server/identity/startup-arbitration.js:10`、`:74` 区分已核实作者和候选。`src/server/identity/input-resolve.js:182` 与 `src/server/identity/startup-discovery.js:80` 表明跨站链接可来自作品或画师页。
- `src/server/notifications/cards.js` 的 A04 只带目标和预览，`src/web/shell/notification-text.js:11` 展示画师与候选号。`src/server/notifications/routes.js:48` 保留详情字段并提供作品链接。`src/server/identity/candidate-reads.js:4` 过滤 catalog_tag，沿用该读面约束，组件单测单独验证标签文案。未发现其他 A04 证据类型直出点。

## 运行证据

1. 工作区 `node --test tests/integration/notifications/25-candidate-preview.test.mjs` 得到 7 tests / 5 pass / 2 fail。第 18 行通知集成用例期望「本地文件夹名匹配：画集_春」，实得「folder_name：」。第 33 行组件用例覆盖七种类型及同类不同名称。
2. 将当前 src、tests 和 package.json 复制到独立临时目录，共用项目依赖，仅在副本修改下列组件。在副本执行 `node --test --test-concurrency=1 "tests/integration/notifications/*.test.*" "tests/unit/web/1046*.test.*"` 得到 49 tests / 49 pass / 0 fail / 0 skipped。保留作品链接、同网址去重、不同来源、只读详情及决定端点。未跑全仓测试。
3. 工作区改动前后需求包检查均为 `PASS_PACKAGE_CHECKS_ONLY`。`node tools/verify-batch-plan.mjs` → `PASS V1–V7`，`node tools/verify-schedule.mjs` → `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`，`node tools/verify-batch-table.mjs B08` → `PASS BATCH-TABLE B08`，`node tools/verify-readers.mjs` → `PASS ZERO-READER keys=2231`。按钩子后缀扫描 src、tests 得 `CODE_COUNT=0`，副本组件 4949 B。

## 临时副本与工作区的差异

[选择] 中文标签放在唯一展示该列表的弹窗中，避免服务端重复传输界面文案。名称和标签作为文本显示，只有原始网址可以生成链接。未识别类型统一显示「其他关联依据」，避免将内部键作为文案。

```diff
--- a/src/web/shell/BindingCandidateDialog.vue
+++ b/src/web/shell/BindingCandidateDialog.vue
@@ -13,8 +13,8 @@
       <div v-if="candidate.evidence.length === 0">未获得可核实的匹配依据</div>
       <ul v-else class="bcd__evidence">
         <li v-for="item in evidenceRows" :key="item.key">
-          {{ item.kind }}：<a v-if="item.href" :href="item.href" target="_blank" rel="noopener noreferrer">{{ item.url }}</a>
-          <template v-else>{{ item.url }}</template><span v-if="item.works.size">（<span
+          {{ item.label }}<template v-if="item.value">：<a v-if="item.href" :href="item.href" target="_blank" rel="noopener noreferrer">{{ item.value }}</a>
+            <template v-else>{{ item.value }}</template></template><span v-if="item.works.size">（<span
             v-for="([label, href], index) in [...item.works]" :key="label"
           >{{ index ? '、' : '' }}<a v-if="href" :href="href" target="_blank" rel="noopener noreferrer">{{ label }}</a>
             <template v-else>{{ label }}</template></span>）</span>
@@ -39,6 +39,16 @@
 import NotificationDialog from './NotificationDialog.vue';
 import { fetchBindingCandidate, confirmBindingCandidate, denyBindingCandidate } from './notification-api.js';
 
+const evidenceLabels = Object.freeze({
+  folder_name: '本地文件夹名匹配',
+  empty_folder_exact: '本地空文件夹名完全匹配',
+  catalog_tag: '站点标签匹配',
+  local_work_candidate: '本地作品回链（作者待核实）',
+  local_work_author: '本地作品回链（作者已核实）',
+  cross_link: '作品或画师页外链',
+  homepage_link: '账号主页链接',
+});
+
 export default {
   name: 'BindingCandidateDialog',
   components: { NotificationDialog },
@@ -55,11 +65,13 @@
     },
     evidenceRows() {
       const rows = new Map();
-      for (const { kind, url, source, workId, workHref } of this.candidate.evidence) {
-        const key = JSON.stringify([kind, url]);
+      for (const { kind, url, name, tag, source, workId, workHref } of this.candidate.evidence) {
+        const value = url ?? name ?? tag;
+        const key = JSON.stringify([kind, value]);
         if (!rows.has(key)) {
+          const label = Object.hasOwn(evidenceLabels, kind) ? evidenceLabels[kind] : '其他关联依据';
           const href = /^https?:\/\//i.test(url) ? url : null;
-          rows.set(key, { key, kind, url, href, works: new Map() });
+          rows.set(key, { key, label, value, href, works: new Map() });
         }
         if (source && workId !== undefined) rows.get(key).works.set(`${source} ${workId}`, workHref);
       }
```

## 第 2—5 项自证（仅限候选差异）

2. 模块化。组件只整理和渲染关联依据，未新增导出、深引用、继承或可变全局状态。文案表冻结，分组数据只存在于计算属性中。
3. 唯一实现。直接替换原展示与分组逻辑，复用原链接和作品去重路径，无数据迁移或二次改写。
4. 有效调用。渲染直接消费 label 与 value，保留无值时的说明，未新增 API 或重复校验账号身份。站点标签仅经组件输入测试，不改变详情过滤。
5. 修改空间。七种文案集中在一个表内，调整措辞无需修改通知卡、接口或存储。
