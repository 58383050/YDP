# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: settings\1098-pixiv-home-login.spec.js >> 1098 并发登录：Danbooru 等待期间 Pixiv 的结果仍显示，两边均能完成
- Location: tests\e2e\settings\1098-pixiv-home-login.spec.js:49:1

# Error details

```
Test timeout of 30000ms exceeded.
```

```
Error: page.waitForResponse: Test timeout of 30000ms exceeded.
```

# Page snapshot

```yaml
- generic [ref=e3]:
  - generic:
    - banner [ref=e4]:
      - generic [ref=e6]:
        - button "画师" [ref=e8] [cursor=pointer]: ≡
        - searchbox "当前勾选画师" [ref=e10]
        - generic [ref=e12]:
          - button "下载" [ref=e13] [cursor=pointer]
          - button "仪表盘" [ref=e16] [cursor=pointer]
          - button "暗色" [ref=e19] [cursor=pointer]
          - button "全屏" [ref=e22] [cursor=pointer]
          - button "设置" [ref=e25] [cursor=pointer]
          - button "退出" [ref=e28] [cursor=pointer]
    - dialog [ref=e31]:
      - generic [ref=e32]:
        - banner [ref=e33]:
          - heading "扩展设置" [level=2] [ref=e34]
          - button "关闭扩展设置" [ref=e35] [cursor=pointer]: 关闭
        - tablist "扩展设置分区" [ref=e36]:
          - tab "平台账号管理" [selected] [ref=e37] [cursor=pointer]
          - tab "来源优先级" [ref=e38] [cursor=pointer]
          - tab "数据管理" [ref=e39] [cursor=pointer]
        - tabpanel "平台账号管理" [ref=e41]:
          - generic [ref=e42]:
            - generic [ref=e43]:
              - heading "已有账号" [level=2] [ref=e44]
              - region [ref=e45]:
                - heading "Pixiv" [level=3] [ref=e46]
                - generic [ref=e47]: 尚未登录
              - region [ref=e48]:
                - heading "Danbooru" [level=3] [ref=e49]
                - generic [ref=e50]: 尚未登录
            - region [ref=e51]:
              - heading "新账号登录" [level=2] [ref=e52]
              - generic [ref=e53]:
                - heading "Pixiv" [level=3] [ref=e54]
                - generic [ref=e55]:
                  - generic [ref=e56]:
                    - text: Pixiv 登录代理
                    - combobox "Pixiv 登录代理" [disabled] [ref=e57]:
                      - option "默认连接" [selected]
                      - option "7911"
                      - option "7912"
                      - option "7913"
                      - option "7914"
                      - option "7915"
                      - option "7916"
                      - option "7917"
                      - option "7918"
                  - button "Pixiv 浏览器登录" [disabled] [ref=e58] [cursor=pointer]
                  - generic [ref=e59]:
                    - code [ref=e60]: http://127.0.0.1:3135/login.php
                    - button "复制链接" [ref=e61] [cursor=pointer]
                    - button "重新打开" [ref=e62] [cursor=pointer]
                    - button "取消登录" [ref=e63] [cursor=pointer]
                    - generic [ref=e64]: 请在系统浏览器登录后导入 Cookie。所选端口用于校验会话，浏览器使用自己的代理设置。
                  - form "Pixiv Cookie 导入" [ref=e65]:
                    - textbox "Pixiv Cookie" [ref=e70]:
                      - /placeholder: 粘贴 Pixiv Cookie
                    - button "选择 Cookie 文件" [ref=e71] [cursor=pointer]
                    - button "导入 Cookie" [disabled]
              - generic [ref=e73]:
                - heading "Danbooru" [level=3] [ref=e74]
                - generic [ref=e75]:
                  - generic [ref=e76]:
                    - text: Danbooru 登录代理
                    - combobox "Danbooru 登录代理" [ref=e77]:
                      - option "默认连接" [selected]
                      - option "7907"
                  - button "Danbooru 浏览器登录" [ref=e78] [cursor=pointer]
                  - form "Danbooru Cookie 导入" [ref=e79]:
                    - textbox "Danbooru Cookie" [ref=e84]:
                      - /placeholder: 粘贴 Danbooru Cookie
                    - button "选择 Cookie 文件" [ref=e85] [cursor=pointer]
                    - button "导入 Cookie" [disabled]
              - generic [ref=e87]: 已打开系统默认浏览器
  - main [ref=e88]:
    - generic [ref=e91]:
      - generic [ref=e92]: 瀑布流读取失败：HTTP 404
      - button "仅排除已下载" [ref=e94] [cursor=pointer]
  - button "通知" [ref=e96] [cursor=pointer]
```

# Test source

```ts
  1  | import { expect, shot, test } from '../fixtures/proof.js';
  2  | import { startPlatformE2eEnv } from '../fixtures/platform-env.js';
  3  | 
  4  | test('1098 Pixiv 与 Danbooru 可分别等待导入，Pixiv 在线核验失败后可重试', async ({ page }, info) => {
  5  |   const env = await startPlatformE2eEnv();
  6  |   try {
  7  |     env.fakeP.state.mode = 'nologin';
  8  |     await page.goto(`${env.baseUrl}/#/settings/account`);
  9  |     await page.getByTestId('login-P').click();
  10 |     const pixivLink = page.getByText(`${env.fakeP.origin}/login.php`, { exact: true });
  11 |     await expect(pixivLink).toBeVisible();
  12 |     await page.getByTestId('login-D').click();
  13 |     const danbooruLink = page.getByText(`${env.fakeD.origin}/login`, { exact: true });
  14 |     await expect(danbooruLink).toBeVisible();
  15 |     await shot(info, page, 'both-awaiting');
  16 | 
  17 |     const pixiv = page.getByRole('form', { name: 'Pixiv Cookie 导入' });
  18 |     await pixiv.getByLabel('Pixiv Cookie 文件').setInputFiles({
  19 |       name: 'pixiv.txt', mimeType: 'text/plain', buffer: Buffer.from('Cookie: PHPSESSID=777_sid-ok-1\n'),
  20 |     });
  21 |     await pixiv.getByRole('button', { name: '导入 Cookie' }).click();
  22 |     await expect(pixiv.getByRole('status')).toContainText('Cookie 已失效');
  23 |     await expect(pixivLink).toBeVisible();
  24 |     await expect(page.getByTestId('account-uid-P')).toHaveCount(0);
  25 | 
  26 |     env.fakeP.state.mode = 'ok';
  27 |     await pixiv.getByRole('button', { name: '导入 Cookie' }).click();
  28 |     await expect(page.getByTestId('account-uid-P')).toHaveText('777');
  29 |     await expect(pixivLink).toHaveCount(0);
  30 |     await expect(danbooruLink).toBeVisible();
  31 |     await shot(info, page, 'pixiv-saved');
  32 | 
  33 |     const danbooru = page.getByRole('form', { name: 'Danbooru Cookie 导入' });
  34 |     await danbooru.getByLabel('Danbooru Cookie', { exact: true }).fill('DSESS=d-ok-1');
  35 |     await danbooru.getByRole('button', { name: '导入 Cookie' }).click();
  36 |     await expect(page.getByTestId('account-uid-D')).toHaveText('d1');
  37 |     await expect(page.getByTestId('account-uid-P')).toHaveText('777');
  38 |     await expect(danbooruLink).toHaveCount(0);
  39 |   } finally {
  40 |     await env.close();
  41 |   }
  42 | });
  43 | 
     |                            ^ Error: page.waitForResponse: Test timeout of 30000ms exceeded.
```