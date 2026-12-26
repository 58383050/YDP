// B05 M3 S12 退出端点（seq 109）：POST /api/exit，raw 路由（响应由本路由自写）。
// 顺序固定：防重入 → 关本应用 SSE → 等在途 /api 请求排空 → 停监听 → 报完成 → finish 后退进程。
// 成功响应只在「SSE 已关、连接已排空、监听已停」之后写出，故「收到 {ok:true}」＝清理已完成；
// 清理失败点立即回 {ok:false} 且不退出，服务继续可服务（不假报成功）。
// 排空判据＝http.js 的在途计数（不用 server.getConnections：空闲 keep-alive 与 SSE 都计入，
// 实测恒 ≥2、永不收敛）。只覆盖 /api handler；静态流截断无数据损失（自带 bundle）。
import { setTimeout as delay } from 'node:timers/promises';

const DRAIN_INTERVAL_MS = 50;
const DRAIN_DEADLINE_MS = 3000;

function writeJson(res, status, payload) {
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    Connection: 'close',
  });
  res.end(JSON.stringify(payload));
}

// services.stream＝artist-panel/stream.js（close() 结束全部订阅）；
// services.registerWorker＝导入域的忙碌登记口（装了导入域才有）；
// hooks.getServer/getInflight＝组合根闭包（装配时只创建不求值：server/handle 在路由装配之后才初始化）。
export function createLifecycleRoutes(services, hooks) {
  // @state-holder exit-lock — 防重入（不依赖请求携带的幂等键）；仅排空超时与清理失败时解锁。
  let exiting = false;
  // 退出途中按「忙」登记：排队导入不开跑；解锁即恢复，请求本身不动。
  services.registerWorker?.({ busyCount: () => Number(exiting), resume: () => {} });
  return [
    {
      method: 'POST',
      path: '/api/exit',
      raw: true,
      handler: async ({ res }) => {
        if (exiting) {
          writeJson(res, 409, { ok: false, error: 'exit_in_progress' });
          return;
        }
        exiting = true;
        // 1. 关本应用 SSE，让在途请求有机会排空。
        services.stream.close();
        // 2. 等在途 /api 请求降到 1（仅剩本退出请求自身），绝对截止时间，不按固定轮数。
        const deadline = Date.now() + DRAIN_DEADLINE_MS;
        let pending = hooks.getInflight();
        while (pending > 1 && Date.now() < deadline) {
          await delay(DRAIN_INTERVAL_MS);
          pending = hooks.getInflight();
        }
        if (pending > 1) {
          exiting = false; // 服务继续可服务；如实报未排空，不退出
          writeJson(res, 503, { ok: false, error: 'requests_not_drained', pending });
          return;
        }
        // 3. 排空成功后停后台定时任务与监听。
        try {
          await services.onExit?.();
        } catch (err) {
          exiting = false; // 清理未完成：如实报失败，不停监听、不退进程，可再次退出
          writeJson(res, 500, { ok: false, error: err.message });
          return;
        }
        const server = hooks.getServer();
        server.close();
        // 4. 报完成 → 5. 响应写完后退出进程（退出由 finish 触发，不由响应内容承担）。
        writeJson(res, 200, { ok: true });
        res.on('finish', () => {
          server.drain?.();
          process.exit(0);
        });
      },
    },
  ];
}
