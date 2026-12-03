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

if not exist "dist\web\index.html" (
  echo [R275] Building web UI...
  call npm.cmd run build
  if errorlevel 1 (
    echo [R275] Web build failed. See the npm output above.
    goto :failed
  )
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

:launcher_js
const { execFile, spawn } = require('node:child_process');
const { setTimeout: delay } = require('node:timers/promises');
const { promisify } = require('node:util');
const run = promisify(execFile);

const server = spawn(process.execPath, ['src\\server\\main.js'], { stdio: 'inherit' });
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

// The listener PID ties readiness to this launch, even if the configured port is occupied.
async function openWhenReady() {
  const deadline = Date.now() + 30_000;
  const listener = new RegExp(
    '^\\s*TCP\\s+(127\\.0\\.0\\.1:\\d+)\\s+0\\.0\\.0\\.0:0\\s+\\S+\\s+' + server.pid + '\\s*$',
    'm'
  );
  while (Date.now() < deadline) {
    const { stdout } = await run('netstat.exe', ['-ano', '-p', 'tcp'], {
      windowsHide: true, signal: lifecycle.signal, timeout: 5_000,
    });
    const match = listener.exec(stdout);
    if (match) {
      const url = 'http://' + match[1] + '/';
      const response = await fetch(url, {
        redirect: 'manual',
        signal: AbortSignal.any([lifecycle.signal, AbortSignal.timeout(1_000)]),
      }).catch(() => null);
      await response?.body?.cancel();
      if (response?.status === 200 && !lifecycle.signal.aborted) {
        console.log('[R275] Opening ' + url);
        try {
          await run(process.env.ComSpec, ['/d', '/c', 'start', '', url], { windowsHide: true });
        } catch (error) {
          console.error('[R275] Could not open the browser. Open ' + url + ' manually.');
          console.error(error.message);
        }
        return;
      }
    }
    await delay(500, undefined, { signal: lifecycle.signal });
  }
  throw new Error('The server did not return HTTP 200 within 30 seconds.');
}

openWhenReady().catch(error => {
  if (lifecycle.signal.aborted) return;
  console.error('[R275] ' + error.message);
  process.exitCode = 1;
  lifecycle.abort();
  server.kill();
});
