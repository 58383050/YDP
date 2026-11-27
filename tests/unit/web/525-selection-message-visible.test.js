// 525：检索 note 与勾选失败同时存在时，提示位必须同时表达两类事实；
// 勾选失败文案只能来自真实失败的 selectionError，不得靠优先级硬压掉检索提示。
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import Vue from 'vue/dist/vue.common.js';

const PANEL = fs.readFileSync(new URL('../../../src/web/artist-panel/ArtistPanel.vue', import.meta.url), 'utf8');
const HEADER = fs.readFileSync(new URL('../../../src/web/artist-panel/PanelHeader.vue', import.meta.url), 'utf8');

const compile = (template) => {
  const original = globalThis.document;
  globalThis.document = { createElement: () => ({ set innerHTML(value) { this.textContent = value; }, textContent: '' }) };
  try {
    return Vue.compile(template);
  } finally {
    globalThis.document = original;
  }
};

const bindingOf = () => {
  const binding = /:message="([^"]+)"/.exec(PANEL);
  assert.ok(binding, '提示位必须有 message 绑定');
  return binding[1];
};

const messageTextOf = () => {
  const start = PANEL.indexOf('    messageText() {');
  assert.ok(start >= 0, '提示文本必须由唯一的 messageText 组合');
  const end = PANEL.indexOf('\n    },', start);
  assert.ok(end > start, 'messageText 必须闭合');
  return Function(`return ({${PANEL.slice(start, end + 6)}}).messageText;`)();
};

const shown = (context) => {
  const expr = bindingOf();
  const scope = { ...context, messageText: messageTextOf().call(context) };
  return Function('scope', `with (scope) { return (${expr}); }`)(scope);
};

test('525 检索 note 与勾选失败同时出现时，提示位两者都可见', () => {
  const context = { search: { error: '', note: '命中 3 位，无法唯一确定' }, selectionError: '勾选未保存' };
  const text = shown(context);
  assert.match(text, /命中 3 位，无法唯一确定/);
  assert.match(text, /勾选未保存/);
});

test('525 检索失败与勾选失败同时出现时，两类事实都不被吞掉', () => {
  const context = { search: { error: '检索失败，请重试', note: '' }, selectionError: '勾选未保存' };
  const text = shown(context);
  assert.match(text, /检索失败，请重试/);
  assert.match(text, /勾选未保存/);
});

test('525 单个事实出现时提示位保持原文，不产生多余分隔', () => {
  assert.equal(shown({ search: { error: '', note: '命中 3 位，无法唯一确定' }, selectionError: '' }), '命中 3 位，无法唯一确定');
  assert.equal(shown({ search: { error: '', note: '' }, selectionError: '勾选未保存' }), '勾选未保存');
});

test('525 PanelHeader 模板把提示文本原样渲染为可见状态行', () => {
  const template = HEADER.match(/<template>([\s\S]*?)<\/template>/)[1].replace(/<!--[\s\S]*?-->/g, '');
  const { render, staticRenderFns } = compile(template);
  const options = Function(HEADER.match(/<script>([\s\S]*?)<\/script>/)[1].replace('export default', 'return'))();
  const Ctor = Vue.extend({ ...options, render, staticRenderFns });
  const message = '命中 3 位，无法唯一确定；勾选未保存';
  const vnode = new Ctor({ propsData: { message } })._render();
  const found = [];
  const walk = (node) => {
    if (!node) return;
    if (node.data && node.data.attrs && node.data.attrs['data-testid'] === 'panel-search-message') found.push(node);
    for (const child of node.children ?? []) walk(child);
    walk(node.child);
  };
  walk(vnode);
  assert.equal(found.length, 1, '提示位只有一个可见状态行');
  assert.equal(found[0].children[0].text, message);
});
