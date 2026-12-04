import { execFile } from 'node:child_process';
import { join } from 'node:path';
import { promisify } from 'node:util';

const execFileAsync = promisify(execFile);
const INTERNET_SETTINGS = 'HKCU\\Software\\Microsoft\\Windows\\CurrentVersion\\Internet Settings';
const WINDOWS_LOCAL_HOSTS = ['localhost', 'loopback', '127.0.0.1', '[::1]'];

async function readWindowsSettings() {
  const reg = join(process.env.SystemRoot, 'System32', 'reg.exe');
  const { stdout } = await execFileAsync(reg, ['query', INTERNET_SETTINGS], {
    windowsHide: true,
    timeout: 2000,
  });
  return stdout;
}

function bypassesEnvironment(target, noProxy) {
  const targetPort = target.port || (target.protocol === 'https:' ? '443' : '80');
  const hostname = target.hostname.replace(/\.$/, '');
  return noProxy.toLowerCase().split(/[,\s]+/).filter(Boolean).some((entry) => {
    const match = /^(\[[^\]]+\]|[^:]+):(\d+)$/.exec(entry);
    if (match && Number(match[2]) !== Number(targetPort)) return false;
    const pattern = (match?.[1] ?? entry).replace(/\.$/, '');
    const suffix = pattern.replace(/^\*?\./, '');
    return pattern === '*' || (!pattern.startsWith('*.') && hostname === suffix)
      || hostname.endsWith(`.${suffix}`);
  });
}

function windowsProxy(target, settings) {
  const values = Object.fromEntries([...settings.matchAll(
    /^\s*(ProxyEnable|ProxyServer|ProxyOverride)[ \t]+REG_(?:DWORD|SZ)[ \t]+([^\r\n]*)/gm,
  )].map(([, name, value]) => [name, value.trim()]));
  if (!Number(values.ProxyEnable) || !values.ProxyServer) return undefined;

  const host = target.hostname;
  const entries = (values.ProxyOverride ?? '').toLowerCase().split(';').map((entry) => entry.trim()).filter(Boolean);
  if (entries.some((entry) => {
    if (entry === '<local>') return !host.includes('.') && !host.includes(':');
    const pattern = entry.split('*').map((part) => RegExp.escape(part)).join('.*');
    return new RegExp(`^${pattern}$`).test(host);
  })) return undefined;

  if (!values.ProxyServer.includes('=')) return values.ProxyServer;
  const protocol = target.protocol.slice(0, -1);
  return values.ProxyServer.split(';').map((entry) => entry.trim())
    .find((entry) => entry.toLowerCase().startsWith(`${protocol}=`))?.slice(protocol.length + 1);
}

function configuredProxy(value, source, target) {
  const proxy = URL.parse(value.includes('://') ? value : `http://${value}`);
  if (!proxy || !['http:', 'https:'].includes(proxy.protocol)) {
    return { configurationError: `${source}地址无效，请设置 HTTP 或 HTTPS 代理` };
  }
  const endpoint = `${proxy.hostname}:${proxy.port || (proxy.protocol === 'https:' ? '443' : '80')}`;
  return { egress: { kind: 'proxy', url: proxy.href }, label: `${source} ${endpoint} → ${target.host}` };
}

export async function resolveSessionEgress(baseUrl, port, {
  env = process.env, os = process.platform, readSettings = readWindowsSettings,
} = {}) {
  const target = new URL(baseUrl);
  if (port != null) {
    return { egress: { kind: 'port', port }, label: `所选代理 127.0.0.1:${port} → ${target.host}` };
  }
  const direct = { label: `直连 ${target.host}` };
  if (bypassesEnvironment(target, env.no_proxy ?? env.NO_PROXY ?? '')) return direct;

  const httpProxy = env.http_proxy ?? env.HTTP_PROXY;
  const httpsProxy = env.https_proxy ?? env.HTTPS_PROXY;
  const proxy = (target.protocol === 'https:' ? httpsProxy || httpProxy : httpProxy)
    || (env.all_proxy ?? env.ALL_PROXY);
  if (proxy) return configuredProxy(proxy, '环境代理', target);
  if (os !== 'win32' || WINDOWS_LOCAL_HOSTS.includes(target.hostname)) return direct;

  let settings;
  try {
    settings = await readSettings();
  } catch (error) {
    // A missing registry key means the current user has no manual proxy settings.
    if (error.code === 1 && !error.killed) return direct;
    return { configurationError: '无法读取 Windows 系统代理，请检查系统代理设置或选择校验代理端口' };
  }
  const value = windowsProxy(target, settings);
  return value ? configuredProxy(value, 'Windows 系统代理', target) : direct;
}

export function sessionNetworkDetail({ reason, connectionCode, proxyConnectStatus }, label, timeoutMs) {
  if (reason === 'timeout') return `会话校验超时（${label}，${timeoutMs / 1000} 秒）`;
  if (reason === 'read_failed') return `会话响应读取失败（${label}）`;
  if (reason !== 'connection') return undefined;
  if (proxyConnectStatus !== undefined) {
    const cause = proxyConnectStatus === 407 ? '代理需要认证'
      : proxyConnectStatus >= 500 ? '代理上游故障' : '代理拒绝建立隧道';
    return `${cause}（${label}，HTTP ${proxyConnectStatus}）`;
  }
  const cause = {
    ECONNREFUSED: '连接被拒绝',
    ENOTFOUND: '域名解析失败',
    EAI_AGAIN: '域名解析暂时失败',
    ECONNRESET: '连接被重置',
    UND_ERR_CONNECT_TIMEOUT: '建立连接超时',
  }[connectionCode] ?? '无法建立连接';
  return `${cause}（${label}${connectionCode ? `，${connectionCode}` : ''}）`;
}
