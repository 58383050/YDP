// 1066/1030：下载 URL → 站点标识（p/y/d）的唯一识别点。
// 命名、取件头与请求校验共用本函数；识别规则的变化原因与文件名生成无关，故独立成文件。
export function downloadSourceOf(url) {
  let host;
  try {
    host = new URL(String(url)).hostname.toLowerCase();
  } catch {
    return null;
  }
  if (host === 'pixiv.net' || host.endsWith('.pixiv.net') || host.endsWith('.pximg.net')) return 'p';
  if (host === 'yande.re' || host.endsWith('.yande.re')) return 'y';
  if (host === 'danbooru.donmai.us' || host === 'cdn.donmai.us') return 'd';
  return null;
}
