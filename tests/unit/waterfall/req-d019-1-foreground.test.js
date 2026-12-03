// REQ-D019-1 断言 7：封面旋转按钮「按封面图像明暗选择前景色」——色号 [选择]，两分支取值来自
// 既有原件 token（亮底 actionButtonText / 暗底 maskTextColor），本用例锁「随底变化」这一义务。
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { adaptiveForeground } from '../../../src/web/waterfall/foreground-color.js';
import tokens from '../../../src/web/shell/tokens.json' with { type: 'json' };

const WF = tokens.waterfall;
const BRANCHES = { onLightBackground: WF.actionButtonText, onDarkBackground: WF.maskTextColor };

test('REQ-D019-1 封面像素平均色：亮灰与白底取深色，黑底取浅色', () => {
  assert.equal(adaptiveForeground({ r: 220, g: 220, b: 220 }, BRANCHES), WF.actionButtonText);
  assert.equal(adaptiveForeground({ r: 255, g: 255, b: 255 }, BRANCHES), WF.actionButtonText);
  assert.equal(adaptiveForeground({ r: 0, g: 0, b: 0 }, BRANCHES), WF.maskTextColor);
});
