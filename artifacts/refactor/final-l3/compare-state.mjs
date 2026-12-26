import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const evidenceDir = path.dirname(fileURLToPath(import.meta.url));
const sourceRoot = path.resolve(fileURLToPath(new URL('../../../', import.meta.url)));
const read = (name) => JSON.parse(fs.readFileSync(path.join(evidenceDir, name), 'utf8').replace(/^\uFEFF/, ''));
const pre = read('prestate.json');
const post = read('poststate.json');
const rulesBefore = read('preloaded-rules.json');
const candidates = read('candidate-hashes.json');
const sha256 = (file) => createHash('sha256').update(fs.readFileSync(file)).digest('hex').toUpperCase();

const sourceDistEqual = JSON.stringify(pre.sourceDist) === JSON.stringify(post.sourceDist);
const sourceRulesUnchanged = JSON.stringify(pre.sourceRules) === JSON.stringify(post.sourceRules);
const databaseUnchanged = JSON.stringify(pre.database) === JSON.stringify(post.database);
const rulesUnchanged = rulesBefore.every((rule) => {
  const expected = path.normalize(rule.path);
  const now = post.rules.find((item) => path.normalize(item.path) === expected);
  return now && now.sha256 === rule.sha256 && now.readOnly;
});
const candidateFilesUnchanged = candidates.every((item) => {
  const file = path.join(sourceRoot, item.path);
  return fs.existsSync(file) && sha256(file) === item.sourceSha256;
});
const runnerFilesUnchanged = candidates.every((item) => {
  const file = path.join('D:\\tmp\\r275-l2-runner', item.path);
  return fs.existsSync(file) && sha256(file) === item.sourceSha256;
});
const backendModule = path.join('D:\\tmp\\r275-l2-runner', 'dist/backend/r275_backend.node');
const desktopDir = path.join('D:\\tmp\\r275-l2-runner', 'dist/desktop');
const desktopFiles = fs.existsSync(desktopDir)
  ? fs.readdirSync(desktopDir).sort().map((name) => {
    const file = path.join(desktopDir, name);
    return { name, bytes: fs.statSync(file).size, sha256: sha256(file) };
  })
  : [];

const result = {
  head: post.head,
  databaseUnchanged,
  databaseBefore: pre.database,
  databaseAfter: post.database,
  sourceDistEqual,
  sourceRulesUnchanged,
  rulesUnchanged,
  candidateFilesUnchanged,
  runnerFilesUnchanged,
  backendModule: fs.existsSync(backendModule) ? {
    path: backendModule,
    bytes: fs.statSync(backendModule).size,
    sha256: sha256(backendModule),
  } : null,
  desktopFiles,
  productionPortBefore: pre.productionPort.listeners,
  productionPortAfter: post.productionPort.listeners,
  productionPortUnchanged: JSON.stringify(pre.productionPort.listeners) === JSON.stringify(post.productionPort.listeners),
  isolatedPortAfter: post.isolatedPort?.listeners ?? null,
  runnerProcessesAfter: post.runnerProcesses,
};
fs.writeFileSync(path.join(evidenceDir, 'state-comparison.json'), `${JSON.stringify(result, null, 2)}\n`, 'utf8');
console.log(JSON.stringify(result, null, 2));
