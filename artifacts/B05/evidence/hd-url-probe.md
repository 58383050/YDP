# B05 M4 高清取图远端解析探测（方案 §8 风险表）

日期：2026-11-17　性质：只读探测（不写库、不写盘、不使用任何生产账号/凭据）
目的：核「库内无图像 URL 事实，需按单作品重查适配器」在真实来源上是否成立；不支持则如实降级。

## 方法与结果

| 来源 | 适配器既有方法 | 探测命令（等价路径） | 结果 |
|---|---|---|---|
| D | `danbooru.js#fetchPosts({tags:'id:<pid>',limit:1})` → `works[0].fileUrl` | `curl -m 15 'https://danbooru.donmai.us/posts.json?tags=id%3A100&limit=1'` | **200**；`file_url=https://cdn.donmai.us/original/2a/17/2a17448dee3df039688d5f514e1d4ee1.jpg` |
| D 图像字节 | `platform/http-get.js`（binary） | `curl -m 15 -o d.jpg 'https://cdn.donmai.us/original/2a/17/2a17448dee3df039688d5f514e1d4ee1.jpg'` | **200**，`content-type=image/jpeg`，`size=310625`，首 4 字节 `ff d8 ff e0`（JPEG SOI/APP0） |
| Y | `yandere.js#fetchPosts` → `works[0].fileUrl` | `curl -m 20 'https://yande.re/post.json?tags=id%3A100&limit=1'`（两次） | **连接超时**（`status=000`，12s / 20s 各一次） |
| P | `pixiv.js#fetchIllustPages(pid,{cookies})` → `pages[i].originUrl` | `curl -m 10 -H 'Referer: https://www.pixiv.net/' 'https://www.pixiv.net/ajax/illust/100/pages'` | **连接超时**（本机不可达；且该端点需授权会话，未持凭据，不做认证探测） |

## 判定

1. **解析链成立**：D 端到端通过——「适配器单作品重查 → file_url → 二进制取字节 → 内容嗅探 image/jpeg」，
   与 `src/server/preview/hd.js` 的候选链一致；实现不改、不加 URL 拼接。
2. **Y 本次不可达**：属网络环境（连接超时＝`outcome=connection`，`failure.js` 判临时）。产品行为按既有规则：
   临时失败且同页他源许可则回退（B05-R2），否则 `502 preview_fetch_failed` 并保占位——即「如实降级为无法获取高清」。
   解析链本身由 `tests/integration/preview/hd-fetch.test.js` 用本机 HTTP 服务器覆盖（不依赖外网可达性）。
3. **P 需授权会话**：无会话时该候选**不可用**（不记失败、不冒用他账号，`hd.js` 入口判定）；有会话遇 403/429
   按临时失败走同一回退门。未持凭据，未做认证探测；不使用生产 Cookie/Token（工程禁区）。
4. 探测未发现需改方案/改实现的缺陷；未新增任何回退或旁路。

## 复现命令（只读）

```bash
curl -sS -m 15 'https://danbooru.donmai.us/posts.json?tags=id%3A100&limit=1'
curl -sS -m 20 'https://yande.re/post.json?tags=id%3A100&limit=1'
curl -sS -m 10 -H 'Referer: https://www.pixiv.net/' 'https://www.pixiv.net/ajax/illust/100/pages'
```
