# -*- coding: utf-8 -*-
# B04 M6 r3 / E14-b：受控「整改前(带 export) → 整改后(去 export)」各跑一次 verify-readers。
# 目的：贴出真实 keys 变化。该工具只统计「导出函数 return 流上的对象字面量键」
# （tools/verify-readers.mjs:76-116 的 exportedBodies 只收 FunctionDeclaration /
# FunctionExpression / ArrowFunctionExpression 的声明体），而
# FAILURE_TYPE_LABELS = Object.freeze({...}) 的 init 是 CallExpression，从来不是产出键来源，
# 因此去掉 export 不会改变 produced.length —— keys 前后恒相等（仍 PASS）。
# 脚本临时把 export 加回以复现二审 r2 命中的「零消费者公开面」，跑完在 finally 中原样恢复，
# 并断言恢复逐字节相等。E14-b 的实质关闭判据是「零外部消费者 + failureLabel 单一入口」，
# 由 grep/AST 模块级扫描证明，不依赖 keys 数值。
import subprocess
import pathlib

ROOT = pathlib.Path(__file__).resolve().parents[3]
LABELS = ROOT / 'src' / 'web' / 'dashboard' / 'labels.js'
BEFORE = ROOT / 'artifacts' / 'B04' / 'evidence' / 'm6-r3-E14-b-before.txt'
AFTER = ROOT / 'artifacts' / 'B04' / 'evidence' / 'm6-r3-E14-b-after.txt'

final_text = LABELS.read_text(encoding='utf-8')
assert 'const FAILURE_TYPE_LABELS = Object.freeze({' in final_text
assert 'export const FAILURE_TYPE_LABELS' not in final_text, '收工态必须是去 export'


def run_verifier():
    r = subprocess.run(
        ['node', 'tools/verify-readers.mjs'],
        cwd=str(ROOT), capture_output=True, text=True, encoding='utf-8',
    )
    return r.returncode, r.stdout


# ---- 整改前：把 export 加回，复现 r2 的 FAILURE_TYPE_LABELS 零消费者公开面 ----
before_text = final_text.replace(
    'const FAILURE_TYPE_LABELS = Object.freeze({',
    'export const FAILURE_TYPE_LABELS = Object.freeze({',
    1,
)
assert before_text != final_text
try:
    LABELS.write_text(before_text, encoding='utf-8')
    rc_b, out_b = run_verifier()
    BEFORE.write_text(
        'E14-b 整改前（labels.js:210 FAILURE_TYPE_LABELS 带 export，复现 r2 命中的零消费者公开面）\n'
        '命令：node tools/verify-readers.mjs\n' + out_b + f'EXIT={rc_b}\n',
        encoding='utf-8',
    )
finally:
    LABELS.write_text(final_text, encoding='utf-8')

assert LABELS.read_text(encoding='utf-8') == final_text, '必须逐字节恢复收工态'

# ---- 整改后：去掉 export，仅 failureLabel 单一入口 ----
rc_a, out_a = run_verifier()
AFTER.write_text(
    'E14-b 整改后（labels.js:210 FAILURE_TYPE_LABELS 去 export，外部只经 failureLabel 读取）\n'
    '命令：node tools/verify-readers.mjs\n' + out_a + f'EXIT={rc_a}\n',
    encoding='utf-8',
)

last_b = out_b.strip().splitlines()[-1]
last_a = out_a.strip().splitlines()[-1]
print('RESTORED=', LABELS.read_text(encoding='utf-8') == final_text)
print('BEFORE_LAST=', last_b)
print('AFTER_LAST=', last_a)
print('EXPORT_PRESENT_IN_FINAL=', 'export const FAILURE_TYPE_LABELS' in final_text)
