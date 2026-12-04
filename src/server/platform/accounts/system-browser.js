import { execFile } from 'node:child_process';
import { promisify } from 'node:util';

const run = promisify(execFile);

export async function openSystemBrowser(url) {
  const address = new URL(url);
  if (address.protocol !== 'http:' && address.protocol !== 'https:') throw new Error('invalid_login_url');
  if (process.platform === 'win32') {
    // Pass the URL as data. Start-Process uses the registered handler for HTTP(S).
    await run('powershell.exe', ['-NoProfile', '-NonInteractive', '-Command',
      '$ErrorActionPreference = "Stop"; Start-Process -FilePath $env:R275_LOGIN_URL'], {
      env: { ...process.env, R275_LOGIN_URL: address.href },
      windowsHide: true,
    });
  } else {
    await run(process.platform === 'darwin' ? 'open' : 'xdg-open', [address.href]);
  }
}
