# B09 施工整改 r15：N13
## 一、N13 红→绿
命令：`node --test --test-timeout=60000 tests/unit/web/525-artist-submit-form.test.js`
红态（改前）：
```
✖ 525 形态：URL 识别失败后重试仍走链接识别
actual: 'panel', expected: 'identify'
✖ 525 形态：URL 与名称检索交错失败，各自重试不串形态
ℹ tests 3 / pass 1 / fail 2
```
绿态：`ℹ tests 3 / pass 3 / fail 0`
覆盖：URL 失败重试仍 `/api/identify`；名称／UID 失败重试仍 `/api/artist-panel?q=Y%3A777`；URL→名称→URL 交错各自不变形。
## 二、形态唯一产生点
- 唯一判定：`ArtistPanel.vue:272-275` `submit(text, focusId)`；`asHttpUrl` 在组件内仅 `:274` 调用一次。
- 消费点：`onSubmit:270`、`onFocusRequest:314`、`restoreSearch:395`、`retry:398`、`leaveException:441` 均走 `submit`；`retry:398` 复用 `appliedTerm`，无文本专用假设。
- `clearSearch:386-388` 是空词取消语义，不承载提交形态。
## 三、体积与回归
- `ArtistPanel.vue` 19,934→19,955 B（+21 B，≤20000）；新增用例 3,630 B；3 个既有 harness 补 `submit` 绑定（测试替身，非产品旁路）。
- B03 侧栏回归：51/51 pass、0 fail，无「待裁定」项；定向 522—526：154/154 pass。
- 全量：1562 tests / 1561 pass / 0 fail / 1 skip（含并行批次新增用例）。
- `CODE_COUNT=0`；`PASS V1–V7`、`PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`、`PASS BATCH-TABLE B09`、`PASS ZERO-READER keys=1297`。
## 四、五项自证
1. 功能完整：N13 用例 3 例红 1/3→绿 3/3，实现 `ArtistPanel.vue:272-275,398`。
2. 模块化：形态判定只在组件内 `submit`（`:272-275`），无新增跨模块引用、无 `extends`；`@state-holder` 无新增；单文件 19,955 B。
3. 无补丁套补丁：主入口与重试共用同一 `submit`，未加第二分支或 UI 特判。
4. 无多余判定：`focusId` 由调用方传入，仅点击定位使用；无不可达分支。
5. 修改空间：改动限于提交分派 4 行与两处恢复调用，形态事实单一表示。

B09_REMEDIATION_R15: DONE 1 / PARTIAL 0
