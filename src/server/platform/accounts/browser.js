// 受控浏览器启动器（存量整改 2-4）：登录域浏览器生命周期独立，只导出生产缺省 launcher。
// CHROME_CANDIDATES 是 launcher 的唯一输入，随实现同文件持有（不形成反向依赖、不复制常量）。
import { once } from 'node:events';
import fs from 'node:fs';

// [选择]5 生产缺省 launcher：本机已装 Chrome/Edge，专用 user-data-dir；返回 { cookies(), pageUrl(), close() }。
// close() resolve＝自有浏览器进程已结束；结束不了则拒绝，可再次调用。
// 浏览器已起而取页/导航失败时仍抛原错误，并以 err.handle = { close() } 把它交给调用方关闭。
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
  const owned = browser.process(); // 本启动器拉起的那一个进程
  // 库的 close 会吞掉关闭失败照常返回，且不会再次结束进程：关闭完成以自有进程已结束为准。
  const close = async () => {
    await browser.close();
    if (owned.exitCode !== null || owned.signalCode !== null) return;
    const ended = once(owned, 'exit'); // 先订阅：kill 被拒经 'error' 事件抛出
    owned.kill();
    await ended;
  };
  let page;
  try {
    const pages = await browser.pages();
    page = pages[0] ?? (await browser.newPage());
    await page.goto(loginUrl, { waitUntil: 'domcontentloaded' });
  } catch (err) {
    throw Object.assign(err, { handle: { close } });
  }
  return {
    async cookies() {
      return (await page.cookies()).map((c) => `${c.name}=${c.value}`).join('; ');
    },
    async pageUrl() {
      return page.url();
    },
    close,
  };
}
