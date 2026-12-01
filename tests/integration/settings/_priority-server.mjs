import { createServer } from 'node:http';
import { createHandler } from '../../../src/server/http.js';
import { createSettingsRoutes } from '../../../src/server/settings/routes.js';
import { listenFree } from '../_listen.js';

export async function startPriorityServer(priority, db) {
  const server = createServer(createHandler({ routes: createSettingsRoutes({ priority, db }) }));
  const port = await listenFree(server);
  return {
    url: `http://127.0.0.1:${port}/api/settings/source-priorities`,
    close: () => new Promise((resolve) => server.close(resolve)),
  };
}
