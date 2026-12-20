@echo off
setlocal
cd /d "%~dp0" || (
  echo [R275] Could not enter the project directory.
  goto :failed
)

where /q node.exe
if errorlevel 1 (
  echo [R275] Node.js is missing from PATH. Install Node.js 24 or later.
  goto :failed
)

node.exe -e "const fs=require('node:fs'); const source=fs.readFileSync(process.argv[1],'ascii').split(/\r?\n:build_js\r?\n/)[1].split(/\r?\n:launcher_js\r?\n/)[0]; require('node:vm').compileFunction(source,['require'])(require);" "%~f0"
if errorlevel 1 (
  echo [R275] Web build failed. See the npm output above.
  goto :failed
)

rem Keep this file ASCII with CRLF. Node owns the server and browser readiness.
echo [R275] Starting server...
node.exe -e "const fs = require('node:fs'); const source = fs.readFileSync(process.argv[1], 'ascii').split(/\r?\n:launcher_js\r?\n/)[1]; require('node:vm').compileFunction(source, ['require'], { filename: process.argv[1] })(require);" "%~f0"
if not "%errorlevel%"=="0" goto :failed
exit /b 0

:failed
set "R275_EXIT=%errorlevel%"
if "%R275_EXIT%"=="0" set "R275_EXIT=1"
echo [R275] Startup or server failed with exit code %R275_EXIT%.
pause
exit /b %R275_EXIT%

:build_js
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
function currentBuild() {
  const index = 'dist/web/index.html';
  if (!fs.existsSync(index)) return false;
  const built = fs.statSync(index).mtimeMs;
  const html = fs.readFileSync(index, 'utf8');
  const assets = [...html.matchAll(/(?:src|href)="(\/assets\/[^"?]+)"/g)];
  if (!assets.length || assets.some(match => !fs.existsSync('dist/web' + match[1]))) return false;
  const inputs = ['vite.config.js', 'package.json', 'package-lock.json'];
  for (const root of ['src/web', 'src/shared']) {
    inputs.push(root, ...fs.readdirSync(root, { recursive: true }).map(file => path.join(root, file)));
  }
  return inputs.every(file => fs.statSync(file).mtimeMs <= built);
}
if (!currentBuild()) {
  console.log('[R275] Building web UI...');
  const build = spawnSync('npm.cmd run build', { shell: process.env.npm_config_script_shell || true, stdio: 'inherit' });
  process.exitCode = build.status ?? 1;
}

:launcher_js
const { execFile, spawn } = require('node:child_process');
const { once } = require('node:events');
const { promisify } = require('node:util');
const run = promisify(execFile);

const server = spawn(process.execPath, ['src\\server\\main.js', '--desktop'], {
  stdio: ['inherit', 'inherit', 'inherit', 'ipc'],
});
const lifecycle = new AbortController();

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
async function openWhenReady() {
  const [url] = await once(server, 'message', { signal: lifecycle.signal });
  const deadline = AbortSignal.timeout(30_000);
  const signal = AbortSignal.any([deadline, lifecycle.signal]);
  try {
    const response = await fetch(url, { redirect: 'manual', signal });
    if (response.status !== 200) throw new Error('The homepage returned HTTP ' + response.status + '.');
    await response.arrayBuffer();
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
