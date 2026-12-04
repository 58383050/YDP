// 显示类偏好的取值域：服务端写入校验与各消费界面共用这一处。
export const JUSTIFIED_WIDTH_RANGE = Object.freeze({ min: 100, max: 1200 });
export const PRELOAD_COUNT_RANGE = Object.freeze({ min: 0, max: 5 });

export const THEME_VALUES = Object.freeze(['light', 'dark']);

// [选择] 严格／宽松只认右下角控件实际发出的两个值（GM-043 两种模式）；两值到过滤谓词的
// 映射仍不预置（§18-1）。替代方案：维持任意非空串——偏好包会写入界面认不出的模式。
export const STRICT_MODE = Object.freeze({ strict: 'strict', lenient: 'lenient' });

// 列数档位（seq 697）：0＝自动（原件 selectedColumn:"0"），其余逐字取自冻结原件 :8751
// allColList；:8752 的窗口过滤只属于 virtual 布局，本工程单一 Grid 布局不适用。
export const COLUMN_VALUES = Object.freeze([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 12, 14, 16, 18, 20]);
