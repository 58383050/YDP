# GM-085「现有综合质量、覆盖等算法」规格摘录（旧工程只读参照）

**授权与范围**：用户 2026-11-19 指令——旧实现位于 `D:\program files\tools\codex-yande-pixiv`，授权主控读取以取得 GM-085 所指的「现有算法」规格。本文只登记**定义、常量与判定顺序**，不复制旧工程代码；新工程实现须独立落码到 `src/server/similarity/comparator.js`。

**provenance（旧工程，只读）**：
- `app/visual_matches.py:21-36` 指纹定义；`:39-73` 同页尺寸对判定；`:76-99` 相似入口与直接判定；`:173-191` 同画师内比较与落账分支
- `app/aligned_similarity.py:11-75` 带对齐的相似判定与覆盖
- `app/comparison.py:9-58` 发布身份/来源（只影响落账分类，不参与相似判定）

## 1. 结论：GM-085 的「综合质量、覆盖」在本实现中的确切所指

- **综合质量**＝多维结构差异的**级联 AND 门**：pHash 距离、dHash（水平梯度）距离、灰度皮尔逊相关、RGB 颜色平均绝对误差四项同时满足阈值才判相似；**没有加权总分、没有单一得分**。
- **覆盖**＝对齐窗口在 32×32 归一化域上的面积占比 `coverage=(size/32)^2`，仅在「对齐命中」分支产出，作为该命中的可核度量。
- **无用户阈值入口**：所有阈值是源码内字面常量，无配置、无 DB 读取、无 UI 入口。

## 2. 指纹（32×32 归一化域上的五个事实）

输入＝预览图字节；EXIF 转置后转 RGB；以下全部在内存计算，不落第二份事实。

| 字段 | 定义 | 位宽/形态 |
|---|---|---|
| `pixels` | 灰度图 resize 到 32×32（LANCZOS）后的 1024 个灰度值 | 0—255 |
| `variance` | 上述 1024 值的总体方差（除以 1024） | 实数 |
| `phash` | 对 32×32 灰度做 8×8 二维 DCT（32 点余弦表），取 64 个系数中去掉直流项后的 63 个，按**中位数**（排序后第 31 个，1-based 第 32 个）二值化，位序＝系数遍历序（v 外 u 内） | 63 位整数 |
| `dhash` | 灰度 resize 到 17×16（LANCZOS），逐行比较相邻两像素 `left>right`，16 行 × 16 列 | 256 位整数 |
| `colors` | RGB resize 到 16×16（LANCZOS）的 768 字节 | 0—255 |

> 注意：pHash 是 **63 位**（去直流项），不是 64 位。方案中凡写「64 位」处均须改为 63 位。

## 3. 判定顺序与阈值（唯一权威）

`similarity(a,b)`：先 `direct(a,b)`；为 `null` 再 `aligned(a,b)`；两者皆 `null` 判不相似。任一返回非 `null` 即判相似（对应新工程 `comparePair → 'match'`）。

### 3.1 直接判定（无对齐）

| 序 | 条件 | 阈值（不满足即返回 null） |
|---|---|---|
| 1 | 两侧方差 | 任一侧 `variance < 100` → 拒 |
| 2 | pHash 汉明距离 | `ph > 10` → 拒（即接受 0—10） |
| 3 | dHash 汉明距离率 | `dh = bits/256`；`dh > 0.20` → 拒 |
| 4 | 灰度皮尔逊相关（32×32 pixels） | `corr < 0.94` → 拒 |
| 5 | 颜色平均绝对误差率 | `mean(|Δ|)/(768×255)`；`> 0.12` → 拒 |

命中产出：`{phash_distance, edge_difference=dh, correlation, color_difference, algorithm:'preview-phash-structure-v1'}`。

### 3.2 对齐判定（覆盖产出于此）

1. 两侧方差 `min < 100` → 返回 null。
2. 双向尝试：`(a→b)` 与 `(b→a)`，任一命中即返回。
3. 候选窗口：尺寸 `s ∈ {28,30,32}`；每尺寸的偏移集合 `{0,(32-s)/2,32-s}` 分别作用于 x、y 后取笛卡尔积（28→3×3、30→3×3、32→1×1，共 19 个窗口）；每个窗口裁出后 resize 到 17×16（LANCZOS）算 256 位 dHash 作为描述子。按与目标 `dhash` 的汉明距离升序取前 **2** 个候选。
4. 粗筛：描述子汉明距离 `> 62` → 跳过该候选。
5. 相关打分：把源图按窗口 `(s,x,y)` 仿射变换（BILINEAR）到 32×32，与目标 `pixels` 求皮尔逊相关；窗口越界（`s∉[28,32]` 或 `x,y∉[0,32-s]`）记 −1。初值 `< 0.75` → 跳过。
6. 局部细化：按 `(步长, 半径)` 依次 `(1,2) → (0.5,1) → (0.25,1)`，`ds∈[-半径,半径]`、`dx,dy∈{-1,0,1}`，取相关最大者。
7. 严格对齐门：`corr < 0.965` → 跳过。
8. 结构门：对齐后 256 位 dHash 汉明率 `> 0.18` → 跳过。
9. 颜色门：RGB 16×16 按 `(s/2, x/2, y/2)` 重采样，平均绝对误差率 `> 0.08` → 跳过。
10. 命中产出：`{algorithm:'preview-aligned-content-v1', correlation, edge_difference, color_difference, phash_distance, alignment:{source:'a'|'b', window:[x,y,s,s], coverage:(s/32)^2}}`。

## 4. 作用域与落账分类（不改变相似判定本身）

- 只与**同画师**的其他页比较（`visual_matches.py:174`）。
- 直接命中且 `correlation ≥ 0.985` 时另记内容链接；`same_publication_image` 成立时另记发布重复；其余命中记 `visual_candidate` 关系（`:179-190`）。新工程按 017 表语义落对事实，不复制旧表结构。

## 5. 机器可核的等价判据（写入方案 §6）

1. **常量一致**：`tests/unit/similarity/comparator.constants.test.js` 读 `artifacts/B05/m5/legacy-similarity-constants.json`，逐键断言 `comparator.js` 导出的 `CONSTANTS` 严格相等（键集合、数值、比较方向）；新增/缺失键即 fail。
2. **判定规则一致（纯函数层）**：`decideDirect(metrics)`／`decideAligned(metrics)` 与上表逐门对应；对每道门构造**阈值内/阈值外各 1 例**（含 `ph=10/11`、`dh=0.20/0.201`、`corr=0.94/0.9399`、`color=0.12/0.1201`、`corr=0.965/0.9649`、`edge=0.18/0.1801`、`color=0.08/0.0801`），断言判定与规格表一致。
3. **度量确定性**：`metricsOfPair(coverA, coverB)` 对同一固定 PNG 字节两次调用，返回 `metrics` 逐字段严格相等（确定性；不读时间/随机/配置），且形状与方案 §2.1 `metrics` 契约逐键一致（无多余/缺省字段）。指纹各字段的定义见 §2；不设「与旧 PIL 数值逐位相同」的断言（见末注）。
4. **无用户阈值入口**：`rg -n "threshold|阈值" src/server/similarity src/web/waterfall` 0 命中；`comparePair` 只读注入的封面事实，不读配置/DB。
5. **作用域**：同画师过滤由调用方（`pairs` 的候选范围）保证，比较器不自取候选；单测断言跨画师不进入比较（负向）。

> 判据只覆盖上述输入域与规则层。解码/重采样实现（sharp 与旧 PIL 的 LANCZOS 数值差异）不承诺逐位相同；不得据数值差异反推「未沿用」，也不得以「数值相近」替代规则层断言。
