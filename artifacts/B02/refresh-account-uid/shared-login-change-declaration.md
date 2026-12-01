# B02 账号失效标识更改声明

2026-11-28 用户同意先登记范围，再修改共用登录模块。

```text
BATCH=B02
SEQ=90,812
MUTATE=src/server/platform/accounts/login.js
```

本单只允许登录失效事件保留调用方已知的授权账号 UID。核对其他账号重新登录后仍保留该账号的失效提示，以及未提供 UID 的既有调用语义。
