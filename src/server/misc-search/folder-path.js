import fs from 'node:fs';
import path from 'node:path';
const DEFAULT_ROOT = 'D:\\1uid备份\\新建文件夹';
export function createMiscFolderPath({ prefs }) {
  const read = () => prefs.get('misc_search_root') ?? DEFAULT_ROOT;
  const status = () => ({ root: path.resolve(read()), source: prefs.get('misc_search_root') == null ? 'default' : 'custom' });
  return {
    status,
    setFolder(folder) {
      if (typeof folder !== 'string' || !folder.trim() || !fs.existsSync(folder) || !fs.statSync(folder).isDirectory()) throw Object.assign(new Error('invalid_misc_search_root'), { status: 400 });
      prefs.set('misc_search_root', path.resolve(folder));
    },
    resetFolder() { prefs.delete('misc_search_root'); },
  };
}
