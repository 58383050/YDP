// 测试服务器端口守卫（单一实现，供各域夹具与 e2e 夹具共用）：
// undici（node fetch）对 WHATWG Fetch 规范的 "bad port" 清单内端口拒绝发起请求
//（TypeError: fetch failed / cause: bad port）；Chromium 同源拒绝为 ERR_UNSAFE_PORT。
// listen(0) 由系统在动态端口段内分配（本机 `netsh int ipv4 show dynamicport tcp` 实测
// start 1024 / num 13977，即 1024–15000），该段覆盖清单内 1719/1720/1723/2049/3659/4045/
// 5060/5061/6000/6566/6665—6669/6697/10080 等端口；listen(0) 随机命中时该服务器的所有
// fetch 都会失败。守卫集合＝WHATWG Fetch 标准 "bad port" 清单逐字转录
//（https://fetch.spec.whatwg.org/#bad-port，与 undici 拒绝集一致），不做本地增删；
// 命中即关服换口重听，保证夹具端口永远可被 fetch/浏览器访问。
import http from 'node:http';

// WHATWG Fetch "bad port" 清单（逐字转录，权威口径）。
const BAD_PORTS = new Set([
  1, 7, 9, 11, 13, 15, 17, 19, 20, 21, 22, 23, 25, 37, 42, 43, 53, 69, 77, 79, 87, 95,
  101, 102, 103, 104, 109, 110, 111, 113, 115, 117, 119, 123, 135, 137, 139, 143, 161,
  179, 389, 427, 465, 512, 513, 514, 515, 526, 530, 531, 532, 540, 548, 554, 556, 563,
  587, 601, 636, 989, 990, 993, 995, 1719, 1720, 1723, 2049, 3659, 4045, 5060, 5061,
  6000, 6566, 6665, 6666, 6667, 6668, 6669, 6697, 10080,
]);

export function listenFree(server = http.createServer()) {
  return new Promise((resolve, reject) => {
    const retry = () => {
      server.listen(0, '127.0.0.1', () => {
        const port = server.address().port;
        if (BAD_PORTS.has(port)) {
          server.closeAllConnections();
          server.close(() => retry());
          return;
        }
        resolve(port);
      });
    };
    server.once('error', reject);
    retry();
  });
}
