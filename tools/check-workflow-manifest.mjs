#!/usr/bin/env node
import { readFileSync } from 'node:fs';
import { resolve, relative, sep } from 'node:path';

const ROOT = resolve(import.meta.dirname, '..');
const ALLOWED_MODELS = new Set(['group/group', 'codex/gpt-6.3-astra', 'main-control']);
const TASK_TYPES = new Set(['group-facts', 'group-tests', 'group-gate', 'main-control', 'astra-analysis', 'astra-remediation']);
const MODES = new Set(['saving', 'consuming']);
const LAYERS = new Set(['l0', 'l1', 'l2', 'l3', 'none']);

function fail(message) {
  console.error('FAIL ' + message);
  process.exitCode = 1;
}

function requireString(manifest, key, errors) {
  if (typeof manifest[key] !== 'string' || manifest[key].trim() === '') errors.push(key + ' must be a non-empty string');
}

function requireList(manifest, key, errors, allowEmpty = false) {
  if (!Array.isArray(manifest[key]) || (!allowEmpty && manifest[key].length === 0) || manifest[key].some((x) => typeof x !== 'string' || !x.trim())) {
    errors.push(key + ' must be a ' + (allowEmpty ? 'string' : 'non-empty string') + ' array');
  }
}

function validatePaths(values, errors) {
  for (const value of values ?? []) {
    if (typeof value !== 'string') continue;
    const normalized = value.replaceAll('\\\\', '/');
    if (normalized.startsWith('/') || /^[A-Za-z]:[\\/]/.test(normalized) || normalized.split('/').includes('..') || normalized.includes('\\0')) {
      errors.push('invalid repository path ' + value);
    }
  }
}

function main() {
  const file = process.argv[2];
  if (!file) {
    console.error('usage: node tools/check-workflow-manifest.mjs <manifest.json>');
    process.exitCode = 2;
    return;
  }
  let manifest;
  try {
    manifest = JSON.parse(readFileSync(resolve(ROOT, file), 'utf8').replace(/^\uFEFF/, ''));
  } catch (error) {
    fail('cannot read manifest ' + file + ': ' + error.message);
    return;
  }

  const errors = [];
  for (const key of ['taskType', 'model', 'mode', 'validationLayer', 'reportPath']) requireString(manifest, key, errors);
  requireList(manifest, 'batch', errors);
  requireList(manifest, 'seq', errors);
  requireList(manifest, 'mutate', errors, manifest.readOnly === true);
  validatePaths(manifest.mutate, errors);
  validatePaths([manifest.reportPath], errors);

  if (!TASK_TYPES.has(manifest.taskType)) errors.push('unknown taskType ' + manifest.taskType);
  if (!ALLOWED_MODELS.has(manifest.model)) errors.push('unknown model ' + manifest.model);
  if (!MODES.has(manifest.mode)) errors.push('unknown mode ' + manifest.mode);
  if (!LAYERS.has(manifest.validationLayer)) errors.push('unknown validationLayer ' + manifest.validationLayer);
  if (typeof manifest.readOnly !== 'boolean') errors.push('readOnly must be boolean');
  for (const key of ['allowTests', 'allowProductCode', 'allowBuild', 'allowProduction', 'releaseCandidate']) {
    if (typeof manifest[key] !== 'boolean') errors.push(key + ' must be boolean');
  }

  const groupTask = manifest.taskType?.startsWith('group-');
  const astraTask = manifest.taskType?.startsWith('astra-');
  if (groupTask && manifest.model !== 'group/group') errors.push('group task must use group/group');
  if (astraTask && manifest.model !== 'codex/gpt-6.3-astra') errors.push('astra task must use codex/gpt-6.3-astra');
  if (manifest.taskType === 'main-control' && manifest.model !== 'main-control') errors.push('main-control task must use main-control');
  if (groupTask && manifest.allowProductCode) errors.push('Group cannot modify product code');
  if (manifest.taskType === 'group-facts' && manifest.allowTests) errors.push('group-facts cannot modify tests');
  if (manifest.taskType === 'group-gate' && (manifest.allowTests || manifest.allowProductCode)) errors.push('group-gate is read-only for code and tests');
  if (manifest.taskType === 'astra-analysis' && manifest.allowProductCode) errors.push('astra-analysis cannot modify product code');
  if (manifest.readOnly && (manifest.allowTests || manifest.allowProductCode || manifest.allowBuild || manifest.allowProduction)) errors.push('readOnly task cannot enable mutation or build flags');
  if (manifest.allowProduction && (!manifest.releaseCandidate || manifest.validationLayer !== 'l3')) errors.push('production requires releaseCandidate=true and validationLayer=l3');
  if (manifest.validationLayer === 'l3' && !manifest.releaseCandidate) errors.push('l3 requires releaseCandidate=true');
  if (manifest.taskType === 'main-control' && !manifest.readOnly) errors.push('main-control manifest must be readOnly');

  if (errors.length) {
    for (const error of errors) console.error('  - ' + error);
    process.exitCode = 1;
    return;
  }
  const display = relative(ROOT, resolve(ROOT, file)).split(sep).join('/');
  console.log('PASS ' + display + ' task=' + manifest.taskType + ' model=' + manifest.model + ' layer=' + manifest.validationLayer + ' mutate=' + manifest.mutate.length);
}

main();
