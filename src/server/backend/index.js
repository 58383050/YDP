import { createRequire } from 'node:module';

const load = createRequire(import.meta.url);

export function backend() {
  return load(process.env.R275_BACKEND_MODULE ?? '../../../dist/backend/r275_backend.node');
}

export function openSnapshot(file, settings) {
  const { Reader } = backend();
  const reader = new Reader(file, settings);
  return {
    close: () => reader.close(),
    exec: sql => reader.exec(sql),
    get isTransaction() { return reader.isTransaction; },
    location: () => reader.location(),
    prepare(sql) {
      const all = (...args) => reader.query(sql, args, false);
      return { get: (...args) => reader.query(sql, args, true)[0], all, iterate: all };
    },
  };
}
