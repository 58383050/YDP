F-03 整改完成。启动用例先筛选 `login_invalidated` 事件，再严格核对恰一条 D:d1 失效记录及 `A02:D` 提醒。[整改报告](<D:/program files/tools/codeg-YDP/artifacts/closing-15/rem-r2.md>)

修改前第 6 次复跑复现误报。修改后连续 15 次通过，定向回归 32 项全部通过。全仓串测 2,679 通过、0 失败、1 跳过。`CODE_COUNT=0`，需求包和四支校验器均通过。

仅修改测试断言并生成验收证据，未改生产代码或构建产物，未提交 Git。