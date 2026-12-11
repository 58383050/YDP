'use strict';

const { spawnSync } = require('child_process');
const fs = require('fs');
const path = require('path');

const mode = process.argv[2]; // 'exec' | 'audit'
const dispatchFile = process.argv[3];
const sessionId = process.argv[4]; // optional for audit resume

if (!mode || !dispatchFile || !['exec', 'audit'].includes(mode)) {
  console.error('Usage: node tools/dispatch-agent.cjs <exec|audit> <dispatch-file> [session-id]');
  process.exit(1);
}

const repoRoot = path.resolve(__dirname, '..');
const absDispatch = path.resolve(repoRoot, dispatchFile);

// 1. Run check-dispatch.mjs
const chk = spawnSync('node', [path.join(repoRoot, 'tools/check-dispatch.mjs'), absDispatch], {
  cwd: repoRoot,
  stdio: 'inherit',
});
if (chk.status !== 0) process.exit(chk.status || 1);

const prompt = fs.readFileSync(absDispatch, 'utf8');

if (mode === 'exec') {
  const localAppData = process.env.LOCALAPPDATA || path.join(process.env.USERPROFILE, 'AppData', 'Local');
  const agyBin = path.join(localAppData, 'agy', 'bin');
  const magpieDir = 'D:\\Program Files (x86)\\magpie';
  const env = { ...process.env, PATH: `${agyBin};${magpieDir};${process.env.PATH || ''}` };
  const res = spawnSync(
    path.join(magpieDir, 'magpie.com'),
    ['agy', 'run', '--dangerously-skip-permissions', '--effort', 'high', '--print', prompt],
    { cwd: repoRoot, env, stdio: 'inherit' }
  );
  process.exit(res.status ?? 1);
}

if (mode === 'audit') {
  const appData = process.env.APPDATA || path.join(process.env.USERPROFILE, 'AppData', 'Roaming');
  const codexExe = path.join(
    appData,
    'npm',
    'node_modules',
    '@agentclientprotocol',
    'codex-acp',
    'node_modules',
    '@openai',
    'codex-win32-x64',
    'vendor',
    'x86_64-pc-windows-msvc',
    'bin',
    'codex.exe'
  );
  const args = ['exec'];
  if (sessionId) args.push('resume', sessionId);
  args.push('-m', 'gpt-6.2-sol', '-c', 'model_reasoning_effort=xhigh', '-c', 'openai_base_url=http://localhost:11319/v1');
  const env = { ...process.env, OPENAI_API_KEY: 'agt_codex_rIEitizXxFe1zPpy3nryR9v6WlKAheKg' };
  const res = spawnSync(codexExe, args, {
    cwd: repoRoot,
    env,
    input: prompt,
    stdio: ['pipe', 'inherit', 'inherit'],
  });
  process.exit(res.status ?? 1);
}
