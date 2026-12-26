import base from './playwright.config.js';
import path from 'node:path';

const project = base.projects[0];
const replay = process.env.R275_MATRIX_BROWSER_REPLAY === 'true';
export default {
  ...base,
  outputDir: path.join(import.meta.dirname,replay ? 'playwright-replay-output' : 'playwright-output'),
  workers: 1,
  projects: [{ ...project, use: {
    ...project.use, channel: undefined,
    ...(replay ? {} : { viewport: {width:1280,height:900} }),
    launchOptions: {
      executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe',
      args: ['--disable-background-networking',
        '--proxy-server=' + process.env.R275_MATRIX_BROWSER_PROXY,
        '--proxy-bypass-list=<-loopback>',
        '--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE localhost, EXCLUDE 127.0.0.1'],
    },
  } }],
  webServer: {
    ...base.webServer, cwd: import.meta.dirname,
    env: {...base.webServer.env,R275_DATA_DIR:path.join(import.meta.dirname,replay ? 'replay-db' : 'suite-db'),
      R275_LIBRARY_ROOT:path.join(import.meta.dirname,replay ? 'replay-library' : 'suite-library'),
      R275_PLATFORM_BASE_URL:'http://127.0.0.1:9'},
    stdout:'pipe', stderr:'pipe',
  },
};
