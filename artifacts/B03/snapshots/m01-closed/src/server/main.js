import http from 'node:http';
import { loadConfig } from './config.js';
import { openDatabase, migrate } from './db.js';
import { createHandler } from './http.js';
import { createIdentityRepository } from './identity/repository.js';
import { createIdentityRoutes } from './identity/routes.js';

const config = loadConfig();
const db = openDatabase(config.dbFile);
migrate(db);

const repo = createIdentityRepository(db);

const routes = [
  {
    method: 'GET',
    path: '/api/health',
    handler: () => ({ status: 'ok' }),
  },
  ...createIdentityRoutes({ repo }),
];

const server = http.createServer(createHandler({ routes, staticRoot: config.staticRoot }));
server.listen(config.port, config.host, () => {
  console.log(`R275 访问地址: http://${config.host}:${config.port}/`);
});
