import { spawn as spawnProcess } from 'node:child_process';
import { once } from 'node:events';
import { win32 } from 'node:path';

function privateBrowsers(platform, env) {
  if (platform === 'win32') {
    const roots = [...new Set([
      env.ProgramFiles, env['ProgramFiles(x86)'], env.LOCALAPPDATA,
    ].filter(Boolean))];
    return [
      ...roots.map(root => [win32.join(root, 'Google/Chrome/Application/chrome.exe'), '--incognito']),
      ...roots.map(root => [win32.join(root, 'Microsoft/Edge/Application/msedge.exe'), '--inprivate']),
    ];
  }
  if (platform === 'darwin') {
    return [
      ['/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '--incognito'],
      ['/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge', '--inprivate'],
    ];
  }
  return [['google-chrome', '--incognito'], ['chromium', '--incognito'], ['microsoft-edge', '--inprivate']];
}

export async function openSystemBrowser(url, { platform = process.platform, spawn = spawnProcess, env = process.env } = {}) {
  const address = new URL(url);
  if (address.protocol !== 'http:' && address.protocol !== 'https:') throw new Error('invalid_login_url');
  for (const [file, flag] of privateBrowsers(platform, env)) {
    try {
      const child = spawn(file, [flag, address.href], { shell: false, detached: true, stdio: 'ignore' });
      await once(child, 'spawn');
      child.unref();
      return;
    } catch (error) {
      if (error.code !== 'ENOENT') throw error;
    }
  }
  throw new Error('private_browser_missing');
}
