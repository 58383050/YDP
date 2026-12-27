# 第二阶段五项产品 Bug 修复报告

日期：2026-12-20

## 结果

已按同一单完成五项明确产品 Bug 的最小范围修复。未修改测试断言，未执行全仓门禁，未提交或推送，未重启生产服务，未修改 `.data/r275.db`。

## 修改文件

- `src/server/identity/binding.js`
- `src/server/identity/firstparty-discovery.js`
- `src/server/identity/names.js`
- `src/server/identity/identify.js`
- `src/server/identity/link-import.js`
- `src/web/shell/notification-api.js`
- `src/web/shell/BindingCandidateDialog.vue`
- `src/web/artist-panel/SearchCandidates.vue`

工作树中原有的并行改动均保留，未批量暂存、清理或覆盖未跟踪文件。

## 关键改动

1. B 站数字 UID
   - `BILIBILI` 的纯数字 UID 在绑定归一化和一手站发现候选中保持空显示名。
   - `standard`、`platformNames` 不再从数字 UID 造名。
   - 平台名按当前名称源顺序输出，恢复 Y/D/P 及动态插位回归。

2. 用户确认后的人工保护
   - 带 `artistId` 的显式确认统一走 `importSelected` 和人工绑定写入。
   - 已存在的自动账号在确认后转为 `manual`，保留 `first_full_done`。
   - 后续自动证据继续由 `manual_binding_exists` 保护。

3. Y 社团经 D 标签或 URL 导入
   - 已确认社团名称会被识别为社团导入候选。
   - 两条入口均走 `importSociety`，不创建 D 个人账号。

4. A04 确认错误提示
   - 通知 API 集中映射 `database_locked` 等内部错误码为中文可读提示。
   - 绑定确认弹窗直接显示映射后的提示，失败后保留候选 pending 和可重试状态。

5. 候选列表 Ctrl+A
   - 候选区使用 `@keydown.ctrl.a.stop`，并在候选处理前阻止默认行为。
   - Ctrl+A 不再冒泡到 `PanelList`，不会发出画师列表 `select-batch` 或 selection 请求。

## 自测

- L0：通过
  - 命令：`node tools/validate.mjs l0 --evidence artifacts/B03/circle-y123-20261218/phase2-five-bugs-fix-20261220/l0 --path ...`
  - `git-diff-check`、`git-diff-cached-check`、代码体积、读者检查均通过。
  - 8 个本轮触及文件均未超过 20 KB。

- 直接身份定向用例：6/6 核心用例通过
  - B 站数字 UID 两例通过。
  - 用户确认人工保护通过。
  - 同站第二账号保护通过。
  - Y 社团经 D 标签和 D URL 两例通过。
  - 临时应用补丁测试文件已移除，未保留测试修改。

- 相邻名称回归：562/564 主体用例通过，平台名顺序通过。
- 通知映射 Node 自检：通过，`database_locked` 不再出现在用户提示中。
- Ctrl+A 冒泡静态自检：通过。

## 未纳入本轮的失败

本轮定向 Node 组合中仍有两个共享工作树已有的相邻失败，未归因于五项 Bug 修复，也未修改其断言。

- `tests/integration/identity/names.test.js` 的 `R2C-02 E02` 历史名称展示断言失败。
- `tests/integration/notifications/1046-binding-candidate-view.test.js` 的待归档画师名断言失败。

另外，补丁中的合作署名候选生命周期用例仍有 1 例失败，表现为候选未生成 `502`，与本轮五项明确 Bug 无关。上述项目均保留为未验收事项，未宣称全阶段通过。

证据目录：`artifacts/B03/circle-y123-20261218/phase2-five-bugs-fix-20261220/`
