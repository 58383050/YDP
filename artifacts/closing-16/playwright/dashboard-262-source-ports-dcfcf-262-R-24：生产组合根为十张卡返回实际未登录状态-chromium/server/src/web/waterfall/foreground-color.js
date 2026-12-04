// REQ-D019-1 断言 7：封面旋转图标前景按封面明暗自适应。
// 问题＝给定封面平均色与两候选前景色，按相对亮度选前景；输入是图像像素采样结果，
// 输出只供旋转按钮颜色。中间亮度步骤私有，不为测试暴露。

function relativeLuminance({ r, g, b }) {
  const [red, green, blue] = [r, g, b].map((value) => {
    const c = value / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
}

// 亮底用深色、暗底用浅色；阈值 0.5 是相对亮度的中位分界。
export function adaptiveForeground(background, { onLightBackground, onDarkBackground }) {
  return relativeLuminance(background) > 0.5 ? onLightBackground : onDarkBackground;
}
