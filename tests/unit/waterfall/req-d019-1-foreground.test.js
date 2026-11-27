// REQ-D019-1 断言 7：封面旋转按钮「按封面图像明暗选择前景色」——色号 [选择]，两分支取值来自
// 既有原件 token（亮底 actionButtonText / 暗底 maskTextColor），本用例锁「随底变化」这一义务。
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { adaptiveForeground } from '../../../src/web/waterfall/foreground-color.js';
import tokens from '../../../src/web/shell/tokens.json' with { type: 'json' };

const WF = tokens.waterfall;
const BRANCHES = { onLightBackground: WF.actionButtonText, onDarkBackground: WF.maskTextColor };

test('REQ-D019-1 前景自适应：亮底取深色、暗底取浅色（非固定单色）', () => {
  // 输入边界＝tokens 实际写法：卡底 #dcdcdc（六位）、暗底 #000（三位）——同一函数按底明暗取值
  assert.equal(adaptiveForeground(WF.cardBackground, BRANCHES), WF.actionButtonText);
  assert.equal(adaptiveForeground('#000', BRANCHES), WF.maskTextColor);
  assert.notEqual(
    adaptiveForeground(WF.cardBackground, BRANCHES),
    adaptiveForeground('#000', BRANCHES),
  );
});
