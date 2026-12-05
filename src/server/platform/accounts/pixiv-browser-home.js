import { proxyUrlOf } from '../proxy-egress.js';

// Read the homepage in a fresh Chrome profile. Only the verifier interprets the response.
export async function readPixivBrowserHomepage(url, { cookies, egress, timeoutMs }) {
  const proxy = new URL(proxyUrlOf(egress));
  const { default: puppeteer } = await import('puppeteer-core');
  const browser = await puppeteer.launch({
    channel: 'chrome',
    pipe: true,
    waitForInitialPage: false,
    handleSIGINT: false,
    handleSIGTERM: false,
    handleSIGHUP: false,
    timeout: timeoutMs,
    protocolTimeout: timeoutMs,
    args: ['--disable-gpu', `--proxy-server=${proxy.origin}`],
  });
  try {
    const context = browser.defaultBrowserContext();
    const pairs = cookies.split(/;\s*/).map((pair) => {
      const separator = pair.indexOf('=');
      return { name: pair.slice(0, separator), value: pair.slice(separator + 1), url };
    });
    await context.setCookie(...pairs);
    const page = await context.newPage();
    const response = await page.goto(url, { waitUntil: 'domcontentloaded', timeout: timeoutMs });
    const redirectedOffDomain = new URL(response.url()).origin !== new URL(url).origin;
    const status = response.status();
    return {
      status, redirectedOffDomain,
      body: status === 200 && !redirectedOffDomain ? await response.text() : '',
      headers: { cfMitigated: response.headers()['cf-mitigated'] },
    };
  } finally {
    await browser.close();
  }
}
