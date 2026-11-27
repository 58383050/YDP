# B06 M1 整改 J-3（R4-3）

| 常量 | 结论 | 证据 | 说明 |
|---|---|---|---|
| `WATERFALL_THEME` | 去 `export` | `src/server/platform/ui-pref-catalog.js:8` | 仅本文件第 16、37 行读取，无标识符外部读者。 |
| `WATERFALL_COLUMNS` | 去 `export` | `src/server/platform/ui-pref-catalog.js:10` | 仅本文件第 18、42 行读取，无标识符外部读者。 |
| `WATERFALL_ANCHOR` | 去 `export` | `src/server/platform/ui-pref-catalog.js:12` | 仅本文件第 20、55 行读取，无标识符外部读者。 |
| `WATERFALL_HOTKEYS` | 去 `export` | `src/server/platform/ui-pref-catalog.js:13` | 仅本文件第 21、59 行读取，无标识符外部读者。 |

**前后命中**

- 前：`rg -n "WATERFALL_(THEME|COLUMNS|ANCHOR|HOTKEYS)" src tests` 仅 12 行命中本文件（8、10、12、13、16、18、20、21、37、42、55、59）。
- 后：同命令仍仅上述 12 行；8、10、12、13 行由 `export const` 变为 `const`，其余命中不变。
- `rg -n "^export const WATERFALL_" src/server/platform/ui-pref-catalog.js` 仅剩 9、11、15 行（`STRICT`、`BLACKLIST`、`PREF_KEYS`）；三者均有外部导入，保留。
- HTTP 客户端读取字面字符串（如 `src/web/shell/theme-state.js:17`、`src/web/shell/hotkeys.js:77`、`src/web/waterfall/WaterfallPage.vue:241`），不导入常量，故不受导出面收敛影响。

**定向验证**

- `node --test tests/integration/waterfall/prefs-restart.test.js tests/unit/waterfall/layout-model.test.js` → `tests 6 / pass 6 / fail 0`。
- `node --test tests/unit/web/theme-state.test.js tests/unit/web/hotkeys.test.js tests/integration/crawl/ui-prefs-restart.test.js` → `tests 10 / pass 10 / fail 0`。
- `wc -c src/server/platform/ui-pref-catalog.js` → `5538`（≤20000）。

B06_M1_FIX_J3: DONE 4 / PARTIAL 0
