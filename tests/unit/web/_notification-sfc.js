// 通知侧栏用例的共用夹具：从 SFC 原文装出可渲染的组件选项（依赖按名注入，不起浏览器），
// 并在渲染出的虚拟节点树上按 data-testid 取节点与文字。
import fs from 'node:fs';
import Vue from 'vue/dist/vue.common.js';
import { scrollVisibility } from '../../../src/web/shell/scroll-visibility.js';
import { candidateProfile, pixivArtworksUrl } from '../../../src/shared/artist-profile.js';

const SRC = new URL('../../../src/web/', import.meta.url);

export const readWeb = (relPath) => fs.readFileSync(new URL(relPath, SRC), 'utf8');

function compile(template) {
  const original = globalThis.document;
  globalThis.document = { createElement: () => ({ set innerHTML(value) { this.textContent = value; }, textContent: '' }) };
  try {
    return Vue.compile(template);
  } finally {
    globalThis.document = original;
  }
}

export function loadSfc(relPath, deps = {}) {
  deps = { scrollVisibility, candidateProfile, pixivArtworksUrl, getShell: () => ({ topbarHidden: false }), ...deps };
  const text = readWeb(relPath);
  const scriptAt = text.indexOf('<script>');
  const template = text
    .slice(text.indexOf('<template>') + '<template>'.length, text.lastIndexOf('</template>', scriptAt))
    .replace(/<!--[\s\S]*?-->/g, '');
  const script = text
    .slice(scriptAt + '<script>'.length, text.indexOf('</script>'))
    .replace(/^import\s[\s\S]*?;\s*$/gm, '')
    .replace(/^export\s+(?=function|const|let|var)/gm, '')
    .replace('export default', 'return');
  const options = Function(...Object.keys(deps), script)(...Object.values(deps));
  const { render, staticRenderFns } = compile(template.trim());
  return { ...options, render, staticRenderFns };
}

export function renderSfc(options, propsData = {}) {
  const Ctor = Vue.extend(options);
  const vm = new Ctor({ propsData });
  return { vm, tree: vm._render() };
}

function walk(node, visit) {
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

export function componentsOf(tree, name) {
  const found = [];
  walk(tree, (node) => {
    if (node.componentOptions?.Ctor.options.name === name) found.push(node);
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

// <style> 或 .css 原文 → [选择器, 声明块]（去注释；@media 等嵌套规则本组样式不使用）。
export function styleRules(relPath) {
  const text = readWeb(relPath);
  const css = relPath.endsWith('.css') ? text : (text.match(/<style[^>]*>([\s\S]*?)<\/style>/)?.[1] ?? '');
  return [...css.replace(/\/\*[\s\S]*?\*\//g, '').matchAll(/([^{}]+)\{([^}]*)\}/g)].map((rule) => [rule[1].trim(), rule[2]]);
}
