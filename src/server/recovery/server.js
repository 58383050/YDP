// 数据库损坏时的 recovery 模式 HTTP 服务启动器（seq 773）。
import http from 'node:http';
import { createHandler } from '../http.js';
import { createRecoveryRoutes } from './routes.js';

export function startRecoveryServer({ config, backupDir }) {
  const routes = createRecoveryRoutes({ config, backupDir });
  const handle = createHandler({ routes, staticRoot: config.staticRoot });
  const server = http.createServer(handle);
  server.listen(config.port, config.host, () => {
    console.log(`R275 恢复模式访问地址: http://${config.host}:${config.port}/`);
  });
  return server;
}
