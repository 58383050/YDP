// 首页核验与 AJAX 使用同一站点上下文，端口授予的会话优先于客户端默认值。
export function pixivRequestHeaders(origin, cookies, headers) {
  return {
    referer: new URL('/', origin).href,
    'user-agent': 'Mozilla/5.0',
    ...headers,
    ...(cookies && { cookie: cookies }),
  };
}
