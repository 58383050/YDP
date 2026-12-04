import fs from 'node:fs';
import path from 'node:path';
import { badRequest, notFound } from '../errors.js';

export function resolveBackupTarget(backupDir, input, fsOps = fs) {
  if (typeof input !== 'string' || input.trim() === '') throw badRequest('backup_file_required');
  const trimmed = input.trim();
  const baseDir = path.resolve(backupDir);
  const absolute = path.isAbsolute(trimmed);
  const candidate = absolute ? path.resolve(trimmed) : path.resolve(baseDir, trimmed);
  if (!absolute && !candidate.startsWith(baseDir + path.sep)) throw badRequest('bad_path');
  if (path.basename(candidate).startsWith('.part-') || !candidate.endsWith('.sqlite')) {
    throw badRequest('bad_path');
  }
  if (!fsOps.existsSync(candidate)) throw notFound('backup_not_found');
  return candidate;
}
