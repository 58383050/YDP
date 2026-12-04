// 受控浏览器启动器（存量整改 2-4）：登录域浏览器生命周期独立，只导出生产缺省 launcher。
// CHROME_CANDIDATES 是 launcher 的唯一输入，随实现同文件持有（不形成反向依赖、不复制常量）。
import { once } from 'node:events';
import fs from 'node:fs';

// [选择]5 生产缺省 launcher：本机已装 Chrome/Edge；登录句柄提供 Cookie、页面观测和窗口关闭。
// close() resolve＝自有浏览器进程已结束；结束不了则拒绝，可再次调用。
// 浏览器已起而取页/导航失败时仍抛原错误，并以 err.handle = { close() } 把它交给调用方关闭。
const CHROME_CANDIDATES = [
  String.raw`C:\Program Files\Google\Chrome\Application\chrome.exe`,
  String.raw`C:\Program Files (x86)\Google\Chrome\Application\chrome.exe`,
  String.raw`C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe`,
  String.raw`C:\Program Files\Microsoft\Edge\Application\msedge.exe`,
];

export async function puppeteerLauncher({ platform, loginUrl, userDataDir, port }) {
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
    userDataDir: port == null ? userDataDir : undefined,
    args: port == null ? [] : [`--proxy-server=http://127.0.0.1:${port}`, '--proxy-bypass-list=<-loopback>'],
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
    reopen: () => page.bringToFront(),
    async cookies() {
      if (page.isClosed()) throw new Error('login_window_closed');
      return cookieHeader(page, new URL(loginUrl).origin);
    },
    readPixivHomepage: (url) => readHomepage(browser, url),
    accountDetails: (uid) => readAccountDetails({ browser, origin: new URL(loginUrl).origin, platform, uid }),
    close,
  };
}

async function cookieHeader(page, url) {
  return (await page.cookies(url)).map(({ name, value }) => `${name}=${value}`).join('; ');
}

async function readHomepage(browser, url) {
  const tab = await browser.newPage();
  try {
    const cookiesBefore = await cookieHeader(tab, url);
    const reply = await tab.goto(url, { waitUntil: 'domcontentloaded', timeout: 5000 });
    if (!reply) return null;
    return {
      status: reply.status(),
      url: reply.url(),
      body: await reply.text(),
      cookiesBefore,
      cookiesAfter: await cookieHeader(tab, reply.url()),
    };
  } finally {
    await tab.close();
  }
}

async function readAccountDetails({ browser, origin, platform, uid }) {
  const tab = await browser.newPage();
  async function open(url) {
    const reply = await tab.goto(url, { waitUntil: 'domcontentloaded', timeout: 5000 });
    return reply?.ok() && new URL(tab.url()).origin === new URL(url).origin;
  }

  try {
    if (platform === 'P') {
      let username = null;
      const profile = `${origin}/users/${uid}`;
      if (await open(profile) && new URL(tab.url()).pathname === `/users/${uid}`) {
        username = await tab.$eval('meta[property="og:title"]', (tag) => tag.content.replace(/\s*-\s*pixiv$/i, '').trim())
          .catch(() => null);
      }
      const portal = 'https://accounts.pixiv.net/mail-address/change';
      const email = origin === 'https://www.pixiv.net' && await open(portal)
        ? await tab.$eval('input[type="email"]', (input) => input.value || null).catch(() => null)
        : null;
      return { uid, username, email };
    }
    if (platform === 'D') {
      if (!await open(`${origin}/settings`)) return { uid };
      const email = await tab.evaluate((accountUid) => {
        const form = document.querySelector(`form[action="/users/${CSS.escape(accountUid)}"]`);
        const labels = [...(form?.querySelectorAll('#basic-settings-section label') ?? [])];
        const entry = labels.find((label) => label.textContent.trim() === 'Email');
        return entry?.nextElementSibling?.firstChild?.textContent.trim().match(/^[^\s@]+@[^\s@]+\.[^\s@]+/)?.[0] ?? null;
      }, uid);
      return { uid, email };
    }
    if (!await open(`${origin}/user/edit`) || new URL(tab.url()).pathname !== '/user/edit') return null;
    const details = await tab.evaluate(() => ({
      username: document.querySelector('input[name="user[name]"]')?.value,
      email: document.querySelector('input[name="user[email]"]')?.value || null,
    }));
    const cookies = await tab.cookies(origin);
    const userInfo = cookies.find(({ name }) => name === 'user_info')?.value;
    const uid = userInfo && /^([1-9]\d*);/.exec(decodeURIComponent(userInfo))?.[1];
    return uid && details.username ? { ...details, uid } : null;
  } finally {
    await tab.close();
  }
}
