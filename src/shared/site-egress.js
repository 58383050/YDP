export function sitePortKey(source, port) {
  return source + ':' + port;
}

export function defaultsToDirect(source) {
  return ['BILIBILI', 'WEIBO', 'LOFTER'].includes(source);
}

export function portLabel(port) {
  return port === 0 ? '直连 (direct)' : port;
}
