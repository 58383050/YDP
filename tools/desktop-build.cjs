// Shared by Vite and the Windows desktop launcher. No dependency on Vite at startup.
const fs = require('node:fs');
const path = require('node:path');
const { createHash } = require('node:crypto');

const stamp = 'dist/desktop-build.json';
function tree(root, folder) {
  return fs.readdirSync(path.join(root, folder), { recursive: true, withFileTypes: true })
    .filter(item => item.isFile())
    .map(item => path.relative(root, path.join(item.parentPath, item.name)).replaceAll('\\', '/'));
}

function digest(root, names) {
  const hash = createHash('sha256');
  for (const name of names.sort()) {
    const bytes = fs.readFileSync(path.join(root, name));
    hash.update(JSON.stringify([name, bytes.length])).update(bytes);
  }
  return hash.digest('hex');
}

function inputs(root) {
  return digest(root, ['tools/desktop-build.cjs', 'vite.config.js', 'package.json', 'package-lock.json',
    ...tree(root, 'src/web'), ...tree(root, 'src/shared'),
    ...['.env', '.env.local', '.env.production', '.env.production.local']
      .filter(name => fs.existsSync(path.join(root, name)))]);
}

function output(root) {
  const files = tree(root, 'dist/web');
  if (!files.includes('dist/web/index.html') || !files.some(name => name.endsWith('.js'))) {
    throw new Error('Incomplete desktop assets');
  }
  return digest(root, files);
}

function currentBuild(root = process.cwd()) {
  try {
    const saved = JSON.parse(fs.readFileSync(path.join(root, stamp), 'utf8'));
    return saved.inputs === inputs(root) && saved.files.every(name => /^src\/server\//.test(name) &&
      !name.includes('..')) && saved.extra === digest(root, saved.files) && saved.output === output(root);
  } catch {
    return false;
  }
}

function stampPlugin(root = process.cwd()) {
  let before;
  return {
    name: 'r275-desktop-build',
    apply: 'build',
    buildStart() {
      before = inputs(root);
    },
    writeBundle() {
      const files = [...new Set([...this.getModuleIds()]
        .filter(id => path.isAbsolute(id))
        .map(id => path.relative(root, id.split('?')[0]).replaceAll('\\', '/'))
        .filter(name => name.startsWith('src/server/')))];
      const target = path.join(root, stamp);
      if (inputs(root) !== before) throw new Error('Web sources changed during build');
      const metadata = { inputs: before, files, extra: digest(root, files), output: output(root) };
      const tmp = target + '.' + process.pid;
      fs.writeFileSync(tmp, JSON.stringify(metadata));
      fs.renameSync(tmp, target);
    },
  };
}
module.exports = { currentBuild, stampPlugin };
