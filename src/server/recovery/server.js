// 数据库损坏时的 recovery 模式 HTTP 服务启动器（seq 773）。
import http from 'node:http';
import { createHandler } from '../http.js';
import { createRecoveryRoutes } from './routes.js';

export function createRecoveryServer({ config, backupDir }) {
  const routes = createRecoveryRoutes({ config, backupDir });
  const handle = createHandler({ routes, staticRoot: config.staticRoot });
  return http.createServer(handle);
}
