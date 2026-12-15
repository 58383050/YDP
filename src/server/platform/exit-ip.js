// 239：公网单播 IPv4 判定。唯一口径＝IANA「IPv4 特殊用途地址登记」中的非全局可达段全表
//（私网/回环/链路本地/CGNAT/协议分配/TEST-NET/基准测试/组播/保留/本网络）——特殊用途段内
// 的地址不可能是可验证的真实出口公网 IP，与不可解析同样归入「可验证不足」。
const NON_PUBLIC_V4 = [
  [0x00000000, 8], // 0/8 本网络（this network）
  [0x0A000000, 8], // 10/8 私网
  [0x64400000, 10], // 100.64.0.0/10 共享地址空间（CGNAT）
  [0x7F000000, 8], // 127.0.0.0/8 回环
  [0xA9FE0000, 16], // 169.254.0.0/16 链路本地
  [0xAC100000, 12], // 172.16.0.0/12 私网
  [0xC0000000, 24], // 192.0.0.0/24 IETF 协议分配
  [0xC0000200, 24], // 192.0.2.0/24 TEST-NET-1
  [0xC0586300, 24], // 192.88.99.0/24 6to4 中继任播（已废弃）
  [0xC0A80000, 16], // 192.168.0.0/16 私网
  [0xC6120000, 15], // 198.18.0.0/15 基准测试
  [0xC6336400, 24], // 198.51.100.0/24 TEST-NET-2
  [0xCB007100, 24], // 203.0.113.0/24 TEST-NET-3
  [0xE0000000, 4], // 224.0.0.0/4 组播
  [0xF0000000, 4], // 240/4 保留（含 255.255.255.255 广播）
];

function isPublicIpv4([a, b, c, d]) {
  const value = ((a << 24) | (b << 16) | (c << 8) | d) >>> 0;
  return !NON_PUBLIC_V4.some(([base, bits]) => {
    const mask = (0xFFFFFFFF << (32 - bits)) >>> 0;
    return ((value & mask) >>> 0) === base;
  });
}

// 239：可验证出口公网 IP 的解析——形状合法且必须是公网单播地址。
// 非法段值（999.…）、私网/回环/链路本地/保留段都不是「真实出口公网 IP」，
// 与不可解析同样归入「可验证不足 → 不登记 → 待确认并暂停」。
export function parseExitIp(body) {
  const text = String(body ?? '').trim();
  const m = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/.exec(text);
  if (m == null) return null;
  const octets = m.slice(1).map(Number);
  if (octets.some((n) => n > 255)) return null;
  return isPublicIpv4(octets) ? octets.join('.') : null;
}

export function createExitCache(clock) {
  // @state-holder exit-ip-cache — successful measurements expire independently of reuse.
  const measurements = new Map();
  return {
    read(key, nodeRef) {
      const entry = measurements.get(key);
      if (!entry) return null;
      const age = clock() - entry.at;
      if (age >= 0 && age < 30 * 60_000 && entry.nodeRef === nodeRef) return entry.ip;
      measurements.delete(key);
      return null;
    },
    invalidate(key) {
      measurements.delete(key);
    },
    save(key, ip, nodeRef) {
      measurements.set(key, { nodeRef, ip, at: clock() });
    },
  };
}
