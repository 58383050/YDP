// B06 M1 整改 J-2（R4-2 共灭划界）：前景色按底色明暗自适应（REQ-D019-1 断言 7）。
// 问题＝给定底色与两候选前景色，按相对亮度选前景（封面旋转按钮唯一消费方）；
// 输入边界＝tokens 实际写法（#rgb／#rrggbb），中间亮度步骤私有、不为测试暴露。

// sRGB 相对亮度（WCAG 同式）：分量归一后线性化，0.2126/0.7152/0.0722 加权。
function relativeLuminance(hex) {
  const digits = String(hex).slice(1);
  const full = digits.length === 3 ? [...digits].map((c) => c + c).join('') : digits;
  const [r, g, b] = [0, 2, 4]
    .map((i) => Number.parseInt(full.slice(i, i + 2), 16) / 255)
    .map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

// 前景色按底色明暗自适应（REQ-D019-1 断言 7：封面旋转按钮「按封面图像明暗选择前景色」，
// 具体色号 [选择]——本工程取既有原件取值：亮底用 actionButtonText、暗底用 maskTextColor，
// 不新增原件没有的文字色）。阈值 0.5 为相对亮度的中位分界。
export function adaptiveForeground(background, { onLightBackground, onDarkBackground, threshold = 0.5 } = {}) {
  return relativeLuminance(background) > threshold ? onLightBackground : onDarkBackground;
}
