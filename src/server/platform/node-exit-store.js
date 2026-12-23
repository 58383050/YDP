import { parseExitIp } from './exit-ip.js';

export function createNodeExitStore({ db = null, clock = () => Date.now() } = {}) {
  // @state-holder node-exit-ip-cache — long-term node_ref -> verified public exit IP cache backed by SQLite.
  const entries = new Map();
  const select = db?.prepare('SELECT exit_ip FROM node_exit_ip WHERE node_ref = ?');
  const upsert = db?.prepare(
    'INSERT INTO node_exit_ip (node_ref, exit_ip, verified_at) VALUES (?, ?, ?) '
    + 'ON CONFLICT(node_ref) DO UPDATE SET exit_ip = excluded.exit_ip, verified_at = excluded.verified_at',
  );
  const remove = db?.prepare('DELETE FROM node_exit_ip WHERE node_ref = ?');

  if (db) {
    for (const row of db.prepare('SELECT node_ref, exit_ip FROM node_exit_ip').all()) {
      const valid = parseExitIp(row.exit_ip);
      if (row.node_ref && valid) entries.set(row.node_ref, valid);
    }
  }

  function get(nodeRef) {
    if (typeof nodeRef !== 'string' || !nodeRef) return null;
    if (entries.has(nodeRef)) return entries.get(nodeRef);
    const row = select?.get(nodeRef);
    const valid = row ? parseExitIp(row.exit_ip) : null;
    if (valid) entries.set(nodeRef, valid);
    return valid;
  }

  function save(nodeRef, ip) {
    if (typeof nodeRef !== 'string' || !nodeRef) return null;
    const valid = parseExitIp(ip);
    if (!valid) return null;
    entries.set(nodeRef, valid);
    upsert?.run(nodeRef, valid, clock());
    return valid;
  }

  function invalidate(nodeRef) {
    if (typeof nodeRef !== 'string' || !nodeRef) return;
    entries.delete(nodeRef);
    remove?.run(nodeRef);
  }

  function asNameCache(keyOf) {
    return {
      read(name) {
        return get(keyOf(name));
      },
      save(name, ip) {
        save(keyOf(name), ip);
      },
      invalidate(name) {
        invalidate(keyOf(name));
      },
    };
  }

  return { get, save, invalidate, asNameCache };
}
