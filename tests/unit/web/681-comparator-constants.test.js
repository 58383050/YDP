import test from 'node:test';
import assert from 'node:assert/strict';
import { CONSTANTS } from '../../../src/server/similarity/comparator.js';
import constantsFile from '../../../artifacts/B05/m5/legacy-similarity-constants.json' with { type: 'json' };

test('681-comparator-constants: 契约常量与机读常量文件逐键严格相等', () => {
  const keyTree = (value) => {
    if (Array.isArray(value)) return value.map(keyTree);
    if (value && typeof value === 'object') {
      return Object.fromEntries(Object.keys(value).sort().map((key) => [key, keyTree(value[key])]));
    }
    return typeof value;
  };
  assert.deepEqual(keyTree(CONSTANTS), keyTree(constantsFile));
  assert.equal(CONSTANTS.schema, constantsFile.schema);
});
