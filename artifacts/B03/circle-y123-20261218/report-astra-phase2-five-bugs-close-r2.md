# 第二阶段五项 Bug 收尾复核

日期：2026-12-20

## 结论

本轮两项失败中，1 项是真实产品缺陷，已修复并通过定向测试。1 项是旧断言与当前名称规则冲突，未修改测试断言。

## 1. 835-import-identity-boundaries.test.mjs:71

判定为真实产品缺陷。

带 `artistId` 的识别请求包含多个候选时，原实现只对首个候选调用 `importSelected`，其余候选没有继续经过自动关联流程，因此第二个个人候选 `502` 未进入待核队列，实际为空。

修复 `src/server/identity/identify.js` 后，首个选中候选走人工导入，其余候选继续走自动关联，社团候选仍走社团分支。

定向结果：

```text
node --test --test-reporter=spec tests/integration/identity/835-import-identity-boundaries.test.mjs
5 tests, 5 passed, 0 failed
```

## 2. names.test.js:169

判定为旧断言与当前规则冲突，未修改断言。

确切证据如下：

- `artifacts/B03/circle-y123-20261218/report-group-phase2-latest-name-account-rulings-inventory.md:61-66` 规定账号显示名与 `artist_name` 历史名称分开保存。
- 同文件 `:105`、`:117-118` 要求保留历史名称、旧名检索和账号改名后的旧名，不得丢弃历史数据。
- 同文件 `:163-165` 明确保留 R2C-02 的历史名称负例，同时要求当前站点用户名与历史名称分开展示。
- 当前 `src/server/identity/names.js` 的 `hoverNames()` 按规则返回全部未证伪的 `former` 行。平台账号改名只更新账号显示名和来源名，不删除历史 `former` 行。

该用例中，`P_OLD` 先是标准名，随后因 Y 名优先变为历史 `former`。之后 P 账号改名为 `Y_OLD` 再改为 `P_NEW`，不会删除 `P_OLD` 历史记录。因此实际 `['P_OLD', 'Y_OLD']` 符合当前规则，期望 `['Y_OLD']` 会要求丢弃 `P_OLD`，与现行裁决冲突。

定向结果：

```text
node --test --test-reporter=spec tests/integration/identity/835-import-identity-boundaries.test.mjs tests/integration/identity/names.test.js
17 tests, 16 passed, 1 failed
```

唯一失败仍为上述旧断言，身份边界文件已全绿。

## 范围

未修改测试断言，未执行全仓门禁，未提交推送，未重启生产服务，未修改 `.data/r275.db`。
