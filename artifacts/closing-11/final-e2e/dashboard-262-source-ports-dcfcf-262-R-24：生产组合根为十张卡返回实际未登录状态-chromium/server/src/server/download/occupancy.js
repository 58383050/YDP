// 726/GM-207 + 1066：目标目录占用事实——盘上文件、在办任务将要写的路径、
// 图库在册且当前在盘的文件三处事实合并。纯命名文法由 naming.js 独立承担。
import fs from 'node:fs';
import path from 'node:path';
import { withFreeName } from './naming.js';
import { isActiveStatus } from './task-status.js';

export function freeNameOf({ root, relPath, repo, libraryRepo, fsOps = fs, exceptTaskId = null }) {
  const requested = String(relPath).replace(/\\/g, '/');
  const slash = requested.lastIndexOf('/');
  const folder = slash >= 0 ? requested.slice(0, slash) : '';
  const taken = new Set();
  const ignored = new Set(['ENOENT', 'ENOTDIR', 'EACCES', 'EPERM']);
  try {
    for (const entry of fsOps.readdirSync(path.join(root, folder), { withFileTypes: true })) {
      if (entry.isFile()) taken.add(entry.name);
    }
  } catch (err) {
    if (!ignored.has(err.code)) throw err;
  }
  for (const task of repo.listTasks()) {
    if (!isActiveStatus(task.status) || task.id === exceptTaskId) continue;
    const posix = String(task.target_rel_path).replace(/\\/g, '/');
    const taskSlash = posix.lastIndexOf('/');
    if ((taskSlash >= 0 ? posix.slice(0, taskSlash) : '') === folder) {
      taken.add(posix.slice(taskSlash + 1));
    }
  }
  for (const file of libraryRepo.listAllFiles()) {
    const posix = String(file.rel_path).replace(/\\/g, '/');
    if (posix.split('/')[0] !== folder || file.present === 0) continue;
    taken.add(posix.slice(posix.lastIndexOf('/') + 1));
  }
  return withFreeName(requested, taken);
}
