const net = require('node:net');
const fs = require('node:fs');
const path = require('node:path');
const childProcess = require('node:child_process');
const { syncBuiltinESMExports } = require('node:module');

const registry = process.env.R275_MATRIX_LOOPBACK;
const originalListen = net.Server.prototype.listen;
net.Server.prototype.listen = function (...args) {
  this.prependOnceListener('listening', () => {
    const address = this.address();
    if (typeof address !== 'object' || !address) return;
    const key = path.join(registry, String(address.port));
    fs.writeFileSync(key, String(process.pid));
    this.once('close', () => {
      try {
        if (fs.readFileSync(key,'utf8') === String(process.pid)) fs.unlinkSync(key);
      } catch (error) {
        if (error.code !== 'ENOENT') throw error;
      }
    });
  });
  return originalListen.apply(this,args);
};

const originalConnect = net.Socket.prototype.connect;
net.Socket.prototype.connect = function (...args) {
  const [options] = net._normalizeArgs(Array.isArray(args[0]) ? args[0] : args);
  if (options.path) return originalConnect.apply(this,args);
  const host = options.host ?? 'localhost';
  const loopback = host === 'localhost' || host === '::1' || host === '0:0:0:0:0:0:0:1'
    || (net.isIPv4(host) && host.startsWith('127.')) || (host.startsWith('::ffff:127.') && net.isIPv6(host));
  if (loopback) {
    try {
      const owner = Number(fs.readFileSync(path.join(registry, String(Number(options.port))), 'utf8'));
      process.kill(owner, 0);
      return originalConnect.apply(this,args);
    } catch (error) {
      if (!['ENOENT','ESRCH','EPERM','EINVAL'].includes(error.code)) throw error;
    }
  }
  process.stderr.write('[matrix-owned-loopback] rejected an unowned socket\n');
  queueMicrotask(() => this.destroy(Object.assign(new Error('local test fixture listener unavailable'),{code:'ECONNREFUSED'})));
  return this;
};

const guard = __filename.replaceAll('\\','/');
const originalSpawn = childProcess.spawn;
childProcess.spawn = function(file,args,options) {
  if (typeof file === 'string' && /(?:^|[\\/])node(?:\.exe)?$/i.test(file) && Array.isArray(args) && options?.env) {
    const original = options.env.NODE_OPTIONS ?? '';
    if (!original.includes(guard)) {
      options = {...options,env:{...options.env,R275_MATRIX_LOOPBACK:registry,NODE_OPTIONS:[original,'--require "'+guard+'"'].filter(Boolean).join(' ')}};
    }
  }
  return originalSpawn.call(this,file,args,options);
};
syncBuiltinESMExports();

