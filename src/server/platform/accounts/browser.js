// 受控浏览器启动器（存量整改 2-4）：登录域浏览器生命周期独立，只导出生产缺省 launcher。
// CHROME_CANDIDATES 是 launcher 的唯一输入，随实现同文件持有（不形成反向依赖、不复制常量）。
import fs from 'node:fs';

// [选择]5 生产缺省 launcher：本机已装 Chrome/Edge，专用 user-data-dir；返回 { cookies(), pageUrl(), close() }。
const CHROME_CANDIDATES = [
  String.raw`C:\Program Files\Google\Chrome\Application\chrome.exe`,
  String.raw`C:\Program Files (x86)\Google\Chrome\Application\chrome.exe`,
  String.raw`C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe`,
  String.raw`C:\Program Files\Microsoft\Edge\Application\msedge.exe`,
];

export async function puppeteerLauncher({ loginUrl, userDataDir }) {
  const executablePath = CHROME_CANDIDATES.find((p) => fs.existsSync(p));
  if (!executablePath) {
    const err = new Error('browser_not_found');
    err.code = 'BROWSER_NOT_FOUND';
    throw err;
  }
  const puppeteer = await import('puppeteer-core');
  const browser = await puppeteer.launch({
    executablePath,
    headless: false,
    userDataDir,
    defaultViewport: null,
  });
  const pages = await browser.pages();
  const page = pages[0] ?? (await browser.newPage());
  await page.goto(loginUrl, { waitUntil: 'domcontentloaded' });
  return {
    async cookies() {
      return (await page.cookies()).map((c) => `${c.name}=${c.value}`).join('; ');
    },
    async pageUrl() {
      return page.url();
    },
    async close() {
      await browser.close();
    },
  };
}
