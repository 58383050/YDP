# B05 M5 整改 r8obs：三处注释／指针（不动逻辑）

范围：只改注释与测试文件头，无运行逻辑变更。改动文件 3 个：
`src/web/waterfall/similarity-session.js`、`src/web/shell/panel-stream.js`、
`tests/unit/web/1068-selection-wiring.test.js`。

## 三处改前 → 改后

1. `src/web/waterfall/similarity-session.js:5`
   - 改前：`// 由正常入口（勾选变化／下一次事件）重试；③ 重排事实随应用回调下发，视图据此决定是否保位。`
   - 改后：`// 由正常入口（勾选变化／下一次事件）重试；③ 完成事实一路下发到视图；视图整轮完成一律回顶（GM-319），`reordered` 只供 GM-320 通知文案。`

2. `src/web/shell/panel-stream.js:2-3`
   - 改前：`// 全仓只此处 new EventSource：web/main.js 登记三个处理器；exit-flow 在 POST 前 close()、`
   - 改后：`// 全仓只此处 new EventSource：web/main.js 登记四个处理器（M5 起含 waterfall-changed），`
   - 改后（新增行）：`// 四类事件的装配唯一处＝shell/stream-wiring.js；exit-flow 在 POST 前 close()、`

3. `tests/unit/web/1068-selection-wiring.test.js:3-5`
   - 改前：`// 页面调用点与「事件→会话→页面」装配见 tests/e2e/waterfall/688-completion-rescroll.spec.js` / `// （整轮完成一律回顶，reordered 两态）与 tests/e2e/waterfall/1068-keep-position.spec.js` / `// （普通后台刷新保位）。`
   - 改后：`// 「事件名 → 会话处理器」这一段见 tests/unit/web/1041-stream-wiring.test.js；` / `// 页面调用点见 tests/e2e/waterfall/688-completion-rescroll.spec.js（整轮完成一律回顶，reordered 两态）` / `// 与 tests/e2e/waterfall/1068-keep-position.spec.js（普通后台刷新保位）。`

## 判据输出

1. `rg -n "视图据此决定是否保位" src/`
   - 输出：（无）　退出码 1（0 命中）PASS
2. `rg -n "登记三个处理器" src/`
   - 输出：（无）　退出码 1（0 命中）PASS
3. `rg -n "1041-stream-wiring" tests/unit/web/1068-selection-wiring.test.js`
   - 输出：`3:// 「事件名 → 会话处理器」这一段见 tests/unit/web/1041-stream-wiring.test.js；`　退出码 0（1 命中）PASS
4. `node --test` 末四行

```
ℹ pass 1168
ℹ fail 0
ℹ cancelled 0
ℹ skipped 1
```

（完整尾部：`tests 1169` / `suites 0` / `pass 1168` / `fail 0` / `cancelled 0` / `skipped 1` / `todo 0`，
`duration_ms 24638.0356`。）

## 五项自证

1. 功能完整：三条整改项逐条落码，判据 1—4 均有可运行输出（见上）。
2. 模块化：只动注释，未新增 import／依赖边、未新增 `extends`、未触碰 `@state-holder` 持有者与读写方；20 KB 未变。
3. 禁止补丁套补丁：清掉的是与实现相反的第二套陈述与失效指针，指向既有唯一实现（`stream-wiring.js`、`1041` 用例），未新增旁路。
4. 禁止给不存在的东西加判定：未新增公开面、未新增校验分支。
5. 修改空间：同一事实改为单点表述（装配唯一处、分工各归其文件），无重复表示。
