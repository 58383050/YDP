@echo off
setlocal
set "R275_LAUNCH_CLOCK=%TIME%"
cd /d "%~dp0" || (
  echo [R275] Could not enter the project directory.
  goto :failed
)

rem Keep this file ASCII with CRLF. One Node process checks assets and launches the server.
node.exe -e "const fs=require('node:fs');const file=process.argv[1];const source=fs.readFileSync(file,'ascii').split(/\r?\n:build_js\r?\n/)[1].replace(/^:launcher_js\r?$/m,'');require('node:vm').compileFunction(source,['require'],{filename:file})(require);" "%~f0" --desktop
if "%errorlevel%"=="9009" echo [R275] Node.js is missing from PATH. Install Node.js 24 or later.
if not "%errorlevel%"=="0" goto :failed
exit /b 0

:failed
set "R275_EXIT=%errorlevel%"
if "%R275_EXIT%"=="0" set "R275_EXIT=1"
echo [R275] Startup or server failed with exit code %R275_EXIT%.
pause
exit /b %R275_EXIT%

:build_js
function checkAssets() {
  const { currentBuild } = require('./tools/desktop-build.cjs');
  const start = Date.now();
  const reuse = currentBuild();
  console.log('[R275] Build decision: ' + (reuse ? 'reuse' : 'rebuild') + ' in ' + (Date.now() - start) + ' ms');
  if (!reuse) {
    console.log('[R275] Building web UI...');
    const build = require('node:child_process').spawnSync('npm.cmd run build', {
      shell: process.env.npm_config_script_shell || true, stdio: 'inherit',
    });
    if (build.status !== 0 || !currentBuild()) {
      console.error('[R275] Web build failed. See the npm output above.');
      process.exitCode = 1;
      return false;
    }
  }
  process.env.R275_BUILD_ACTION = reuse ? 'reuse' : 'rebuild';
  const now = new Date();
  process.env.R275_BUILD_CLOCK = [now.getHours(), now.getMinutes(), now.getSeconds(),
    Math.floor(now.getMilliseconds() / 10)].join(':');
  console.log('[R275] Starting server...');

  return true;
}

const shell = require('node:path').resolve('dist/desktop/r275-desktop.exe');
if (require('node:fs').existsSync(shell)) {
  if (checkAssets()) {
    require('./tools/desktop-window.cjs')(shell, probeHomepage).catch(error => {
      console.error('[R275] Desktop startup failed:', error);
      process.exit(1);
    });
  }
  return;
}

:launcher_js
const { execFile, spawn } = require('node:child_process');
const { once } = require('node:events');
const { promisify } = require('node:util');
const run = promisify(execFile);

const server = spawn(process.execPath, ['src\\server\\main.js', '--desktop', '--await-assets'], {
  stdio: ['inherit', 'inherit', 'inherit', 'ipc'],
});
const lifecycle = new AbortController();
server.once('spawn', () => {
  if (!checkAssets()) {
    lifecycle.abort();
    server.kill();
    return;
  }
  server.send({ action: process.env.R275_BUILD_ACTION, clock: process.env.R275_BUILD_CLOCK });
});

server.once('error', error => {
  console.error('[R275] Could not start the server:', error.message);
  process.exitCode = 1;
  lifecycle.abort();
});

server.once('exit', (code, signal) => {
  if (signal && !lifecycle.signal.aborted) {
    console.error('[R275] Server stopped:', signal);
  }
  process.exitCode ||= code ?? 1;
  lifecycle.abort();
});

// The bound address comes from this child, including when the requested port is zero.

function probeHomepage(url, signal) {
  return new Promise((resolve, reject) => {
    const req = require('node:http').get(url, { signal }, res => {
      res.resume();
      res.once('end', () => {
        if (res.statusCode !== 200) reject(new Error('The homepage returned HTTP ' + res.statusCode + '.'));
        else resolve();
      });
      res.once('error', reject);
    });
    req.once('error', reject);
  });
}

async function openWhenReady() {
  const [url] = await once(server, 'message', { signal: lifecycle.signal });
  const deadline = AbortSignal.timeout(30_000);
  const signal = AbortSignal.any([deadline, lifecycle.signal]);
  try {
    await probeHomepage(url, signal);
  } catch (error) {
    if (deadline.aborted) throw new Error('The server did not return HTTP 200 within 30 seconds.');
    throw error;
  }
  if (lifecycle.signal.aborted) return;
  console.log('[R275] Opening ' + url);
  try {
    await run(process.env.ComSpec, ['/d', '/c', 'start', '', url], { windowsHide: true });
  } catch (error) {
    console.error('[R275] Could not open the browser. Open ' + url + ' manually.');
    console.error(error.message);
  }
}

openWhenReady().catch(error => {
  if (lifecycle.signal.aborted) return;
  console.error('[R275] ' + error.message);
  process.exitCode = 1;
  lifecycle.abort();
  server.kill();
});
