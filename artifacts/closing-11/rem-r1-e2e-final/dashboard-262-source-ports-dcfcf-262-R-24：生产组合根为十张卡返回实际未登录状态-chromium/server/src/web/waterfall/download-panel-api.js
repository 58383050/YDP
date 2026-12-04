// B06 M2（717/718/724/732/733/739）：下载面板只读接口（与点击下载命令分离，满足共灭）。
export async function fetchDownloadPanel() {
  const res = await fetch('/api/download/panel');
  let payload = null;
  try {
    payload = await res.json();
  } catch {
    /* 非 JSON 响应按错误处理 */
  }
  if (!res.ok) throw new Error(payload && payload.error ? payload.error : `HTTP ${res.status}`);
  return payload;
}
