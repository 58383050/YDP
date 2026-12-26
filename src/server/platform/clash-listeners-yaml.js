const TOP_LEVEL_PORT_KEYS = Object.freeze([
  'mixed-port',
  'port',
  'socks-port',
  'redir-port',
  'tproxy-port',
]);

const SOURCE_PROXY_GROUPS = Object.freeze({
  P: port => `PX-${port}`,
  D: port => `D-${port}`,
  Y: port => `YANDE-${port}`,
});

export function groupNameForPort(source, port) {
  const custom = SOURCE_PROXY_GROUPS[source]?.(port);
  if (custom) return custom;
  const tag = String(source ?? '').toUpperCase().replace(/[^A-Z0-9_-]+/g, '') || 'PORT';
  return `${tag}-${port}`;
}

export function extractProviderTemplate(text) {
  const clean = stripBom(String(text ?? ''));
  const jsonDoc = tryParseJsonConfig(clean);
  if (jsonDoc) {
    const groups = Array.isArray(jsonDoc['proxy-groups']) ? jsonDoc['proxy-groups'] : [];
    const px = groups.find(g => /^PX-\d+$/.test(g?.name) && Array.isArray(g?.use) && g.use.length > 0);
    if (px) return { use: [...px.use], ...(px['exclude-filter'] ? { excludeFilter: px['exclude-filter'] } : {}) };
    const providerNames = Object.keys(jsonDoc['proxy-providers'] ?? {});
    return providerNames.length ? { use: providerNames } : null;
  }
  const lines = clean.split(/\r?\n/);
  const groupSection = findTopLevelSection(lines, 'proxy-groups');
  if (groupSection) {
    const items = [];
    let current = null;
    let baseIndent = null;
    for (let i = groupSection.start + 1; i < groupSection.end; i += 1) {
      const line = lines[i];
      if (!line.trim() || /^\s*#/.test(line)) continue;
      const m = ITEM_INDENT_RE.exec(line);
      if (m && (baseIndent == null || m[1].length <= baseIndent.length)) {
        baseIndent = m[1];
        current = [line];
        items.push(current);
      } else if (current) {
        current.push(line);
      }
    }
    for (const item of items) {
      const isPx = item.some(line => /^[ \t]*(?:-[ \t]+)?name:[ \t]*['"]?PX-\d+['"]?[ \t]*$/.test(line));
      if (!isPx) continue;
      const useIdx = item.findIndex(line => /^[ \t]*(?:-[ \t]+)?use:[ \t]*$/.test(line));
      if (useIdx < 0) continue;
      const use = [];
      for (let i = useIdx + 1; i < item.length; i += 1) {
        const m = /^[ \t]*-[ \t]+([\w-]+)[ \t]*$/.exec(item[i]);
        if (!m) break;
        use.push(m[1]);
      }
      if (!use.length) continue;
      const filterLine = item.find(line => /^[ \t]*(?:-[ \t]+)?exclude-filter:[ \t]*/.test(line));
      const excludeFilter = filterLine?.replace(/^[ \t]*(?:-[ \t]+)?exclude-filter:[ \t]*/, '').trim();
      return { use, ...(excludeFilter ? { excludeFilter } : {}) };
    }
  }
  const provSection = findTopLevelSection(lines, 'proxy-providers');
  if (!provSection) return null;
  const use = [];
  for (let i = provSection.start + 1; i < provSection.end; i += 1) {
    const m = /^  ([\w-]+):[ \t]*$/.exec(lines[i]);
    if (m) use.push(m[1]);
  }
  return use.length ? { use } : null;
}

export function mergeProxyGroupsConfig(text, missingGroups, template) {
  if (!Array.isArray(missingGroups) || missingGroups.length === 0 || !template?.use?.length) return text;
  const hasBom = text.startsWith('\uFEFF');
  const clean = hasBom ? text.slice(1) : text;
  const jsonDoc = tryParseJsonConfig(clean);
  if (jsonDoc) {
    const existing = Array.isArray(jsonDoc['proxy-groups']) ? jsonDoc['proxy-groups'] : [];
    const existingNames = new Set(existing.map(g => g?.name));
    const added = missingGroups.filter(name => !existingNames.has(name)).map(name => ({
      name,
      type: 'select',
      use: template.use,
      ...(template.excludeFilter ? { 'exclude-filter': template.excludeFilter } : {}),
    }));
    if (!added.length) return text;
    return (hasBom ? '\uFEFF' : '') + JSON.stringify({ ...jsonDoc, 'proxy-groups': [...existing, ...added] }, null, 2);
  }
  const eol = detectEol(clean);
  const lines = clean.split(/\r?\n/);
  const existingNames = collectNamesFromSection(lines, 'proxy-groups');
  const toAdd = missingGroups.filter(name => !existingNames.has(name));
  if (!toAdd.length) return text;
  const section = findTopLevelSection(lines, 'proxy-groups');
  const formatGroup = (name, itemIndent) => {
    const f = `${itemIndent}  `;
    const out = [];
    if (template.excludeFilter) out.push(`${itemIndent}- exclude-filter: ${template.excludeFilter}`, `${f}name: ${name}`);
    else out.push(`${itemIndent}- name: ${name}`);
    out.push(`${f}type: select`, `${f}use:`, ...template.use.map(p => `${f}- ${p}`));
    return out;
  };
  if (!section) {
    const block = toAdd.flatMap(name => formatGroup(name, ''));
    const hasTrailing = lines.length > 0 && lines.at(-1) === '';
    lines.splice(hasTrailing ? lines.length - 1 : lines.length, 0, 'proxy-groups:', ...block);
    return (hasBom ? '\uFEFF' : '') + lines.join(eol);
  }
  let itemIndent = '';
  for (let i = section.start + 1; i < section.end; i += 1) {
    const match = ITEM_INDENT_RE.exec(lines[i]);
    if (match) { itemIndent = match[1]; break; }
  }
  let insertAt = section.end;
  while (insertAt > section.start + 1 && lines[insertAt - 1].trim() === '') insertAt -= 1;
  lines.splice(insertAt, 0, ...toAdd.flatMap(name => formatGroup(name, itemIndent)));
  return (hasBom ? '\uFEFF' : '') + lines.join(eol);
}

const TOP_LEVEL_PORT_KEY_SET = new Set(TOP_LEVEL_PORT_KEYS);
const TOP_LEVEL_KEY_RE = /^[A-Za-z0-9_-]+:/;
const LISTENER_PORT_LINE_RE = /^[ \t]*(?:-[ \t]+)?port:[ \t]*([^\r\n#]*)/;
const INLINE_PORT_RE = /\bport\s*:\s*["']?(\d+)["']?/g;
const NAME_LINE_RE = /^[ \t]*(?:-[ \t]+)?name:[ \t]*(?:"([^"\r\n]+)"|'([^'\r\n]+)'|([^#\r\n]+))/;
const ITEM_INDENT_RE = /^([ \t]*)-[ \t]+/;

function stripBom(text) {
  return text.startsWith('\uFEFF') ? text.slice(1) : text;
}

function detectEol(text) {
  return text.includes('\r\n') ? '\r\n' : '\n';
}

function isValidPort(value) {
  return Number.isInteger(value) && value >= 1 && value <= 65535;
}

function parsePortValue(raw) {
  if (raw == null) return null;
  const cleaned = String(raw).trim().replace(/^["']|["']$/g, '');
  if (!/^\d+$/.test(cleaned)) return null;
  const port = Number(cleaned);
  return isValidPort(port) ? port : null;
}

function tryParseJsonConfig(clean) {
  if (!clean.trimStart().startsWith('{')) return null;
  try {
    const parsed = JSON.parse(clean);
    return parsed && typeof parsed === 'object' ? parsed : null;
  } catch {
    return null;
  }
}

function findTopLevelSection(lines, key) {
  const prefix = `${key}:`;
  const start = lines.findIndex(line => line.startsWith(prefix) && (line.length === prefix.length || /[ \t#]/.test(line[prefix.length])));
  if (start < 0) return null;
  let end = lines.length;
  for (let i = start + 1; i < lines.length; i += 1) {
    if (TOP_LEVEL_KEY_RE.test(lines[i])) {
      end = i;
      break;
    }
  }
  const rest = lines[start].slice(prefix.length).replace(/#.*$/, '').trim();
  return { start, end, inlineValue: rest };
}

function collectNamesFromSection(lines, key) {
  const names = new Set();
  const section = findTopLevelSection(lines, key);
  if (!section) return names;
  if (section.inlineValue.startsWith('[')) {
    try {
      const items = JSON.parse(section.inlineValue);
      if (Array.isArray(items)) {
        for (const item of items) {
          if (typeof item?.name === 'string' && item.name.trim()) names.add(item.name.trim());
        }
      }
      return names;
    } catch {
      // Fall through to line scan if flow syntax is not strict JSON.
    }
  }
  for (let i = section.start + 1; i < section.end; i += 1) {
    const match = NAME_LINE_RE.exec(lines[i]);
    const value = (match?.[1] ?? match?.[2] ?? match?.[3])?.trim();
    if (value) names.add(value);
  }
  return names;
}

export function extractConfiguredPorts(text) {
  const ports = new Set();
  const clean = stripBom(String(text ?? ''));
  const jsonDoc = tryParseJsonConfig(clean);
  if (jsonDoc) {
    for (const key of TOP_LEVEL_PORT_KEYS) {
      const port = parsePortValue(jsonDoc[key]);
      if (port != null) ports.add(port);
    }
    if (Array.isArray(jsonDoc.listeners)) {
      for (const item of jsonDoc.listeners) {
        const port = parsePortValue(item?.port);
        if (port != null) ports.add(port);
      }
    }
    return ports;
  }

  const lines = clean.split(/\r?\n/);
  for (const line of lines) {
    const colon = line.indexOf(':');
    if (colon <= 0) continue;
    const key = line.slice(0, colon);
    if (!TOP_LEVEL_PORT_KEY_SET.has(key)) continue;
    const raw = line.slice(colon + 1).replace(/#.*$/, '');
    const port = parsePortValue(raw);
    if (port != null) ports.add(port);
  }

  const section = findTopLevelSection(lines, 'listeners');
  if (!section) return ports;
  if (section.inlineValue.startsWith('[')) {
    try {
      const items = JSON.parse(section.inlineValue);
      if (Array.isArray(items)) {
        for (const item of items) {
          const port = parsePortValue(item?.port);
          if (port != null) ports.add(port);
        }
        return ports;
      }
    } catch {
      for (const match of section.inlineValue.matchAll(INLINE_PORT_RE)) {
        const port = parsePortValue(match[1]);
        if (port != null) ports.add(port);
      }
      return ports;
    }
  }

  for (let i = section.start + 1; i < section.end; i += 1) {
    const line = lines[i];
    const blockMatch = LISTENER_PORT_LINE_RE.exec(line);
    if (blockMatch) {
      const port = parsePortValue(blockMatch[1]);
      if (port != null) ports.add(port);
      continue;
    }
    if (line.includes('{') && line.includes('port')) {
      for (const match of line.matchAll(INLINE_PORT_RE)) {
        const port = parsePortValue(match[1]);
        if (port != null) ports.add(port);
      }
    }
  }
  return ports;
}

const LISTENER_PROXY_LINE_RE = /^[ \t]*(?:-[ \t]+)?proxy:[ \t]*(?:"([^"\r\n]+)"|'([^'\r\n]+)'|([^#\r\n]+))/;
const INLINE_PROXY_RE = /\bproxy\s*:\s*(?:"([^"]+)"|'([^']+)'|([^,}\s]+))/;

export function extractListenerProxies(text) {
  const proxies = new Map();
  const clean = stripBom(String(text ?? ''));
  const jsonDoc = tryParseJsonConfig(clean);
  if (jsonDoc) {
    if (Array.isArray(jsonDoc.listeners)) {
      for (const item of jsonDoc.listeners) {
        const port = parsePortValue(item?.port);
        const proxy = typeof item?.proxy === 'string' ? item.proxy.trim() : '';
        if (port != null && proxy) proxies.set(port, proxy);
      }
    }
    return proxies;
  }

  const lines = clean.split(/\r?\n/);
  const section = findTopLevelSection(lines, 'listeners');
  if (!section) return proxies;

  if (section.inlineValue.startsWith('[')) {
    try {
      const items = JSON.parse(section.inlineValue);
      if (Array.isArray(items)) {
        for (const item of items) {
          const port = parsePortValue(item?.port);
          const proxy = typeof item?.proxy === 'string' ? item.proxy.trim() : '';
          if (port != null && proxy) proxies.set(port, proxy);
        }
      }
      return proxies;
    } catch {
      return proxies;
    }
  }

  let itemPort = null;
  let itemProxy = null;
  const flush = () => {
    if (itemPort != null && itemProxy) proxies.set(itemPort, itemProxy);
    itemPort = null;
    itemProxy = null;
  };
  for (let i = section.start + 1; i < section.end; i += 1) {
    const line = lines[i];
    if (ITEM_INDENT_RE.test(line)) flush();
    if (line.includes('{') && line.includes('port')) {
      const portMatch = /\bport\s*:\s*["']?(\d+)["']?/.exec(line);
      const proxyMatch = INLINE_PROXY_RE.exec(line);
      const port = parsePortValue(portMatch?.[1]);
      const proxy = (proxyMatch?.[1] ?? proxyMatch?.[2] ?? proxyMatch?.[3])?.trim();
      if (port != null && proxy) proxies.set(port, proxy);
      continue;
    }
    const portMatch = LISTENER_PORT_LINE_RE.exec(line);
    if (portMatch) {
      itemPort = parsePortValue(portMatch[1]);
      continue;
    }
    const proxyMatch = LISTENER_PROXY_LINE_RE.exec(line);
    if (proxyMatch) {
      itemProxy = (proxyMatch[1] ?? proxyMatch[2] ?? proxyMatch[3])?.trim() || null;
    }
  }
  flush();
  return proxies;
}

function buildListenerName(source, port, usedNames) {
  const tag = String(source ?? '').toLowerCase().replace(/[^a-z0-9_-]+/g, '') || 'port';
  const base = `r275-${tag}-${port}`;
  if (!usedNames.has(base)) {
    usedNames.add(base);
    return base;
  }
  let suffix = 1;
  while (usedNames.has(`${base}-${suffix}`)) suffix += 1;
  const unique = `${base}-${suffix}`;
  usedNames.add(unique);
  return unique;
}

export function findMissingListenerEntries(text, enabledPorts) {
  const clean = stripBom(String(text ?? ''));
  const configured = extractConfiguredPorts(clean);
  const jsonDoc = tryParseJsonConfig(clean);
  const lines = jsonDoc ? null : clean.split(/\r?\n/);

  const proxyGroups = jsonDoc
    ? new Set((Array.isArray(jsonDoc['proxy-groups']) ? jsonDoc['proxy-groups'] : [])
      .map(group => group?.name).filter(name => typeof name === 'string' && name.trim()))
    : collectNamesFromSection(lines, 'proxy-groups');

  const usedNames = jsonDoc
    ? new Set((Array.isArray(jsonDoc.listeners) ? jsonDoc.listeners : [])
      .map(item => item?.name).filter(name => typeof name === 'string' && name.trim()))
    : collectNamesFromSection(lines, 'listeners');

  const uniqueByPort = new Map();
  for (const entry of enabledPorts ?? []) {
    const port = typeof entry === 'number' ? entry : entry?.port;
    const source = typeof entry === 'number' ? '' : entry?.source;
    if (!isValidPort(port) || configured.has(port) || uniqueByPort.has(port)) continue;
    uniqueByPort.set(port, source ?? '');
  }

  return [...uniqueByPort.entries()]
    .sort(([left], [right]) => left - right)
    .map(([port, source]) => {
      const name = buildListenerName(source, port, usedNames);
      const groupCandidate = SOURCE_PROXY_GROUPS[source]?.(port);
      const proxy = groupCandidate && proxyGroups.has(groupCandidate) ? groupCandidate : undefined;
      return {
        listen: '127.0.0.1',
        name,
        port,
        ...(proxy ? { proxy } : {}),
        type: 'mixed',
        udp: false,
      };
    });
}

function formatListenerLines(item, itemIndent) {
  const fieldIndent = `${itemIndent}  `;
  const out = [
    `${itemIndent}- listen: ${item.listen}`,
    `${fieldIndent}name: ${item.name}`,
    `${fieldIndent}port: ${item.port}`,
  ];
  if (item.proxy) out.push(`${fieldIndent}proxy: ${item.proxy}`);
  out.push(`${fieldIndent}type: ${item.type}`, `${fieldIndent}udp: ${item.udp}`);
  return out;
}

export function mergeListenersConfig(text, missingListeners) {
  if (!Array.isArray(missingListeners) || missingListeners.length === 0) return text;
  const hasBom = text.startsWith('\uFEFF');
  const clean = hasBom ? text.slice(1) : text;
  const jsonDoc = tryParseJsonConfig(clean);
  if (jsonDoc) {
    const existing = Array.isArray(jsonDoc.listeners) ? jsonDoc.listeners : [];
    const merged = { ...jsonDoc, listeners: [...existing, ...missingListeners] };
    return (hasBom ? '\uFEFF' : '') + JSON.stringify(merged, null, 2);
  }

  const eol = detectEol(clean);
  const lines = clean.split(/\r?\n/);
  const section = findTopLevelSection(lines, 'listeners');

  if (!section) {
    const block = missingListeners.flatMap(item => formatListenerLines(item, ''));
    const hasTrailingNewline = lines.length > 0 && lines.at(-1) === '';
    if (hasTrailingNewline) {
      lines.splice(lines.length - 1, 0, 'listeners:', ...block);
    } else {
      lines.push('listeners:', ...block);
    }
    return (hasBom ? '\uFEFF' : '') + lines.join(eol);
  }

  if (section.inlineValue === '[]') {
    const block = missingListeners.flatMap(item => formatListenerLines(item, ''));
    lines.splice(section.start, 1, 'listeners:', ...block);
    return (hasBom ? '\uFEFF' : '') + lines.join(eol);
  }

  if (section.inlineValue.startsWith('[')) {
    try {
      const existing = JSON.parse(section.inlineValue);
      if (Array.isArray(existing)) {
        lines[section.start] = `listeners: ${JSON.stringify([...existing, ...missingListeners])}`;
        return (hasBom ? '\uFEFF' : '') + lines.join(eol);
      }
    } catch {
      const closeIndex = lines[section.start].lastIndexOf(']');
      if (closeIndex > 0) {
        const added = missingListeners.map(item => JSON.stringify(item)).join(', ');
        lines[section.start] = `${lines[section.start].slice(0, closeIndex)}, ${added}${lines[section.start].slice(closeIndex)}`;
        return (hasBom ? '\uFEFF' : '') + lines.join(eol);
      }
    }
  }

  let itemIndent = '';
  for (let i = section.start + 1; i < section.end; i += 1) {
    const match = ITEM_INDENT_RE.exec(lines[i]);
    if (match) {
      itemIndent = match[1];
      break;
    }
  }

  let insertAt = section.end;
  while (insertAt > section.start + 1 && lines[insertAt - 1].trim() === '') {
    insertAt -= 1;
  }

  const block = missingListeners.flatMap(item => formatListenerLines(item, itemIndent));
  lines.splice(insertAt, 0, ...block);
  return (hasBom ? '\uFEFF' : '') + lines.join(eol);
}
