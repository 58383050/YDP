# 全站点统一隔离登录与授权需求（2026-12-25）

记录时间：2026-12-25 20:55（本地时间）  
状态：待实现（已按要求停手，仅落盘需求与现状证据）

---

## 1. 核心需求

所有站点的「登录」按钮都应统一做到两件事：

1. **隔离干净的登录/授权窗口**：每次点登录都进入独立干净的浏览器会话/授权页，**不需要用户自己开隐私模式**来隔离不同账号的 Cookie 和登录态。
2. **登录产物与后端凭证格式一致**：登录按钮拉起的流程必须直接产出该站点在后端真正能用的凭证并自动保存入库（不再出现“按钮打开普通网页登录拿 Cookie，后端却拒收 Cookie 只要 Token/OAuth”的割裂）。

---

## 2. 当前现状与已确认的断层

### 2.1 后端凭证格式分三类（`src/server/platform/accounts/gallery-credential.js`）
- **Cookie 类**（支持 Cookie 请求头 / Netscape `cookies.txt`）：`TWITTER`、`ARTSTATION`、`DEVIANTART`、`NEWGROUNDS`、`BILIBILI`、`WEIBO`、`LOFTER` 等。
- **API 凭证类**（`api_key` + `user_id`）：`G`、`R34`（Booru）。
- **Token / OAuth 类（不认 Cookie）**：
  - `TUMBLR`：OAuth 1.0 `access-token` 与 `access-token-secret`（空格分隔，66–69 行）
  - `BLUESKY`：应用密码 + 登录邮箱/handle（7、67 行）
  - `MISSKEY`：API Token（8 行）
  - `PAWOO`：Access Token（8 行）
  - `SKEB`：Bearer Token（8 行）

### 2.2 登录按钮现状（`src/server/platform/accounts/login.js:90-96`、`gallery-login.js:4-23`）
- 对 `galleryLoginUrl(platform)` 命中的站点，点击登录目前只是调 `openLoginPage({ loginUrl: page })` **打开一个普通网页地址**（例如 `TUMBLR` 只打开 `https://www.tumblr.com/login`），并没有：
  - 为每次登录/每个账号提供隔离的干净浏览器会话；
  - 针对 `TUMBLR` 等 OAuth/Token 站点拉起真正的授权流程（如 `gallery-dl oauth:tumblr` 对应的 OAuth 1.0 授权与本地回调）；
  - 自动抓取授权结果并写入 `/api/platform/gallery-accounts`。
- 入口位置：前端 `扩展设置 → 账号`（`ExtensionOverlay.vue` → `AccountSection.vue` → `AccountPanel.vue` → `GalleryAccounts.vue`）。

---

## 3. 目标方案与验收标准

1. **隔离窗口**：
   - 登录窗口使用独立的临时/按账号隔离的浏览器上下文（与用户日常浏览器会话完全隔离），无需手动开启隐私模式。
   - 关闭或完成登录后正确回收/隔离会话状态，避免串号。
2. **按站点协议对接授权流**：
   - `TUMBLR`：点击登录直接触发 OAuth 1.0 授权流程，用户在隔离窗口确认授权后自动获取 `access-token` 与 `access-token-secret` 并保存、触发校验。
   - 其他 Token/OAuth 站点（`MISSKEY`、`PAWOO`、`SKEB`、`BLUESKY`）：对齐各自授权页或一键引导生成并回填对应凭证，避免再打开只产 Cookie 的普通 `/login` 页。
   - Cookie / Booru 站点：在隔离登录窗口完成后自动捕获/回传后端所需的 Cookie 或 `api_key`/`user_id` 并入库校验。
3. **验证口径**：
   - 用户在不开启系统浏览器隐私模式的情况下，同一站点连续切换登录两个不同账号不会串号；
   - `TUMBLR` 点击登录后无需手工进终端跑 `gallery-dl oauth:tumblr`，即可完成授权并使 `gallery_account_health.login_state` 变为 `valid`。
