# B04 M6 二审 r5 · 续跑受阻与恢复记录（2026-11-15 08:05—08:49）

## 1 现象
- 08:05 首次续跑原审核会话 `01a1d602-1ed0-77b2-a10e-62ab849f808a`（该会话已累计 1,735,725 tokens）：
  退出于 `codex_core::session::turn: Failed to run pre-sampling compact` /
  `Error running remote compact task: workspace routing discovery failed`，`.out` = 0 B。
- 08:16 原样重试：同一处失败（`b04m6sr5d`）。
- 08:17 加 `-c model_auto_compact_token_limit=4000000` 重试：同一处失败（`b04m6sr5e`）。
- 08:18 新开会话试探（`codex-new-ultra.cjs`，`b04m6sr5n`）：同样 `workspace routing discovery failed`，
  说明**不是会话体积问题，是网络出口问题**。

## 2 根因（实测）
| 出口 | `https://www.google.com` | `https://github.com` | `https://chatgpt.com/backend-api/me` |
|---|---|---|---|
| 直连 | —— | 403 | 000（不可达） |
| `http://127.0.0.1:7897`（系统代理；`ProxyEnable=1`） | 302 | 200 | **000** |
| `http://127.0.0.1:7898` | —— | —— | **000** |
| `socks5h://127.0.0.1:7897` | —— | —— | 000 |
| `socks5h://127.0.0.1:7898` | —— | —— | **401（可达）** |
| `http://127.0.0.1:7896`（codex 专属入站） | **000** | 000 | **000** |
| `socks5h://127.0.0.1:7896` | —— | —— | **000** |

即：代理本体的 google/github 通道正常，OpenAI 域在该 HTTP 入站上不通；只有 `7898` 的 **socks5** 入站可达。
codex 的 `features.respect_system_proxy = true` 走的是注册表里的 HTTP 代理（7897），因此反复 `Reconnecting…` → compact 失败。

**关于 7896（2026-11-15 08:58 补充，用户指出）**：`clash-verge.yaml` 确有
`listeners: { name: codex-7896, type: mixed, port: 7896, proxy: CODEX-7896-STABLE }`，是给 codex 的专属入站，**首选应当是它**。
但当日复测 7896 对 google / github / openai 一律 `000`，即 `CODEX-7896-STABLE` 这组的节点本身不通，与协议无关（http 与 socks5 都试过）。
故本轮以 7898（`guard-y-dns`，`GUARD-Y-DNS` 组）socks5 作为备用出口跑通。下一轮开审前按「7896 → 7898」顺序探活，用先通者。

## 3 恢复处置（已验证）
续跑脚本改为：`HTTPS_PROXY/HTTP_PROXY/ALL_PROXY = socks5h://127.0.0.1:7898` 且
`-c features.respect_system_proxy=false`（`D:/tmp/codex-resume4.cjs`）。
08:26 启动、08:49 产出 41318 B 报告，exit 0。**未换会话、未换模型、未换判据。**

## 4 判定
- 08:05—08:17 三次失败属**证据出口阻断**，不判 PASS、不判 FAIL、不计轮次。
- 08:26—08:49 为同一会话的有效一轮：`SECOND_REVIEW: FAIL/1`（R5-B01）。
- 后续所有 codex 调用（含二审 r6）一律带上述 socks5 配置；不得再依赖系统 HTTP 代理。

## 5 复算命令
```powershell
curl.exe -s -o NUL -w "%{http_code}" --max-time 10 -x http://127.0.0.1:7897 https://chatgpt.com/backend-api/me   # 000
curl.exe -s -o NUL -w "%{http_code}" --max-time 10 -x socks5h://127.0.0.1:7898 https://chatgpt.com/backend-api/me # 401
```