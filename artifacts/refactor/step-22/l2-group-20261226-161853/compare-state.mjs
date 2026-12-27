import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const evidenceDir = path.dirname(fileURLToPath(import.meta.url));
const sourceRoot = path.resolve(fileURLToPath(new URL('../../../../', import.meta.url)));
const read = (name) => JSON.parse(fs.readFileSync(path.join(evidenceDir, name), 'utf8').replace(/^\uFEFF/, ''));
const pre = read('prestate.json');
const post = read('poststate.json');
const prePort = read('prestate-port.json');
const postPort = read('poststate-port.json');
const isolatedPort = read('poststate-isolated-port.json');
const processes = read('poststate-processes.json');
const rulesBefore = read('preloaded-rules.json');
const candidates = read('candidate-hashes.json');
const sha256 = (file) => createHash('sha256').update(fs.readFileSync(file)).digest('hex').toUpperCase();

const sourceDistEqual = JSON.stringify(pre.sourceDist) === JSON.stringify(post.sourceDist);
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
const backendModuleRecord = fs.existsSync(backendModule) ? {
  path: backendModule,
  bytes: fs.statSync(backendModule).size,
  sha256: sha256(backendModule),
} : null;

const result = {
  head: post.head,
  databaseUnchanged,
  databaseBefore: pre.database,
  databaseAfter: post.database,
  sourceDistEqual,
  rulesUnchanged,
  candidateFilesUnchanged,
  runnerFilesUnchanged,
  backendModule: backendModuleRecord,
  productionPortBefore: prePort.listeners,
  productionPortAfter: postPort.listeners,
  productionPortUnchanged: JSON.stringify(prePort.listeners) === JSON.stringify(postPort.listeners),
  isolatedPortAfter: isolatedPort.listeners,
  runnerProcessesAfter: processes.processes,
};
fs.writeFileSync(path.join(evidenceDir, 'state-comparison.json'), `${JSON.stringify(result, null, 2)}\n`, 'utf8');
console.log(JSON.stringify(result, null, 2));
