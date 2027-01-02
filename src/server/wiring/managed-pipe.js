import { once } from 'node:events';

export const CTRL_PREFIX = '__R275_CTRL__ ';

export function parseManagedPipe(argv = process.argv) {
  const index = argv.indexOf('--pipe');
  if (index < 0) return null;
  const value = argv[index + 1];
  return typeof value === 'string' && value.trim() ? value : null;
}

export function emitControl(event) {
  process.stdout.write(`${CTRL_PREFIX}${JSON.stringify(event)}\n`);
}

export async function attachManagedTransport(server, { pipe, config, onFrameReady, onParentClose }) {
  if (pipe) {
    server.listen(pipe);
    await once(server, 'listening');
    let foregroundBusy = false;
    let buffer = '';
    process.stdin.setEncoding('utf8');
    process.stdin.on('data', (chunk) => {
      buffer += chunk;
      const lines = buffer.split(/\r?\n/);
      buffer = lines.pop() ?? '';
      for (const raw of lines) {
        const line = raw.trim();
        if (line === 'FG 1') foregroundBusy = true;
        else if (line === 'FG 0') foregroundBusy = false;
        else if (line === 'FRAME_READY') onFrameReady?.();
      }
    });
    process.stdin.once('end', () => onParentClose?.());
    process.stdin.resume();
    return {
      port: 0,
      busy: () => foregroundBusy,
      stop() { server.close(); },
      drain() { server.closeIdleConnections?.(); },
    };
  }

  server.listen(config.port, config.host);
  await once(server, 'listening');
  const address = server.address();
  const port = typeof address === 'object' && address ? address.port : config.port;
  return {
    port,
    busy: () => false,
    stop() { server.close(); },
    drain() { server.closeIdleConnections?.(); },
  };
}
