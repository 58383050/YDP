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

export function configuredProxy(value, source, target) {
  const proxy = URL.parse(value.includes('://') ? value : `http://${value}`);
  if (!proxy || !['http:', 'https:'].includes(proxy.protocol)) {
    return { configurationError: `${source}地址无效，请设置 HTTP 或 HTTPS 代理` };
  }
  const endpoint = `${proxy.hostname}:${proxy.port || (proxy.protocol === 'https:' ? '443' : '80')}`;
  return { egress: { kind: 'proxy', url: proxy.href }, label: `${source} ${endpoint} → ${target.host}` };
}

// An explicit NO_PROXY match stops environment and system proxy selection.
export function environmentEgress(target, env = process.env) {
  if (bypassesEnvironment(target, env.no_proxy ?? env.NO_PROXY ?? '')) {
    return { label: `直连 ${target.host}` };
  }
  const httpProxy = env.http_proxy ?? env.HTTP_PROXY;
  const httpsProxy = env.https_proxy ?? env.HTTPS_PROXY;
  const proxy = (target.protocol === 'https:' ? httpsProxy || httpProxy : httpProxy)
    || (env.all_proxy ?? env.ALL_PROXY);
  return proxy ? configuredProxy(proxy, '环境代理', target) : undefined;
}

export function proxyUrlOf(egress) {
  return egress.kind === 'proxy' ? egress.url : `http://127.0.0.1:${egress.port}`;
}
