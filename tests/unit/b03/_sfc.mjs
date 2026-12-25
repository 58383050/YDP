// 本组 SFC 装载器：与 tests/unit/web/_notification-sfc.js 同型，额外去掉具名导出关键字
// （SourceButtons.vue 等把纯函数以 `export function` 导出，直接塞进 Function 体会语法错误）。
// 只供 tests/unit/b03 使用，不改共享 helper。
import fs from 'node:fs';
import Vue from 'vue/dist/vue.common.js';
import { pixivArtworksUrl } from '../../../src/shared/artist-profile.js';

const SRC = new URL('../../../src/web/', import.meta.url);

function compile(template) {
  const original = globalThis.document;
  globalThis.document = { createElement: () => ({ set innerHTML(value) { this.textContent = value; }, textContent: '' }) };
  try {
    return Vue.compile(template);
  } finally {
    globalThis.document = original;
  }
}

export function loadB03Sfc(relPath, deps = {}) {
  deps = { pixivArtworksUrl, getShell: () => ({ topbarHidden: false }), ...deps };
  const text = fs.readFileSync(new URL(relPath, SRC), 'utf8');
  const scriptAt = text.indexOf('<script>');
  const template = text
    .slice(text.indexOf('<template>') + '<template>'.length, text.lastIndexOf('</template>', scriptAt))
    .replace(/<!--[\s\S]*?-->/g, '');
  const script = text
    .slice(scriptAt + '<script>'.length, text.indexOf('</script>'))
    .replace(/^import\s[\s\S]*?;\s*$/gm, '')
    .replace(/^export\s+(function|const|let|class)\s/gm, '$1 ')
    .replace('export default', 'return');
  const options = Function(...Object.keys(deps), script)(...Object.values(deps));
  const { render, staticRenderFns } = compile(template.trim());
  return { ...options, render, staticRenderFns };
}

export function loadB03Named(relPath, name, deps = {}) {
  const text = fs.readFileSync(new URL(relPath, SRC), 'utf8');
  const scriptAt = text.indexOf('<script>');
  const script = text
    .slice(scriptAt + '<script>'.length, text.indexOf('</script>'))
    .replace(/^import\s[\s\S]*?;\s*$/gm, '')
    .replace(/^export\s+(function|const|let|class)\s/gm, '$1 ')
    .replace('export default', 'const __default =');
  return Function(...Object.keys(deps), `${script}\nreturn { default: __default, ${name} };`)(...Object.values(deps));
}

export function renderB03Sfc(options, propsData = {}) {
  const Ctor = Vue.extend(options);
  const vm = new Ctor({ propsData });
  return { vm, tree: vm._render() };
}

export function walk(node, visit) {
  if (!node) return;
  visit(node);
  for (const child of node.children ?? node.componentOptions?.children ?? []) walk(child, visit);
}

export function byTestId(tree, testId) {
  const found = [];
  walk(tree, (node) => {
    if (node.data?.attrs?.['data-testid'] === testId) found.push(node);
  });
  return found;
}

export function textOf(tree) {
  let out = '';
  walk(tree, (node) => {
    if (node.text && !node.isComment) out += node.text;
  });
  return out;
}

export function styleRules(relPath) {
  const text = fs.readFileSync(new URL(relPath, SRC), 'utf8');
  const css = relPath.endsWith('.css') ? text : (text.match(/<style[^>]*>([\s\S]*?)<\/style>/)?.[1] ?? '');
  return [...css.replace(/\/\*[\s\S]*?\*\//g, '').matchAll(/([^{}]+)\{([^}]*)\}/g)].map((rule) => [rule[1].trim(), rule[2]]);
}
