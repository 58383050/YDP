const AXES = new Set(['width', 'height']);
const OPS = new Set(['gte', 'lte', 'eq']);

function known(value) { return Number.isFinite(value) && value >= 0; }

function evaluate(node, resolution) {
  if (!node || node.enabled === false) return true;
  if (node.kind === 'cmp') {
    const value = resolution?.[node.axis];
    if (!known(value)) return true;
    if (node.op === 'gte') return value >= node.value;
    if (node.op === 'lte') return value <= node.value;
    return value === node.value;
  }
  if (node.kind === 'not') return !evaluate(node.child, resolution);
  if (node.kind === 'group') {
    const children = (node.children ?? []).filter((child) => child?.enabled !== false);
    if (children.length === 0) return true;
    return node.op === 'or'
      ? children.some((child) => evaluate(child, resolution))
      : children.every((child) => evaluate(child, resolution));
  }
  return true;
}

export function matchesResolution(tree, resolution) {
  if (!tree || tree.enabled === false) return true;
  return evaluate(tree.root ?? tree, resolution);
}

function validateNode(node) {
  if (!node || typeof node !== 'object') throw invalid('invalid_pref_value');
  if (node.kind === 'cmp') {
    if (!AXES.has(node.axis) || !OPS.has(node.op) || !Number.isInteger(node.value) || node.value < 0) throw invalid('invalid_pref_value');
  } else if (node.kind === 'not') validateNode(node.child);
  else if (node.kind === 'group') {
    if (!['and', 'or'].includes(node.op) || !Array.isArray(node.children) || typeof node.enabled !== 'boolean') throw invalid('invalid_pref_value');
    node.children.forEach(validateNode);
  } else throw invalid('invalid_pref_value');
}
function invalid(message) { return Object.assign(new Error(message), { status: 400 }); }
export function validateResolutionFilter(value) {
  if (!value || typeof value !== 'object' || typeof value.enabled !== 'boolean') throw invalid('invalid_pref_value');
  validateNode(value.root);
  return JSON.stringify(value);
}
