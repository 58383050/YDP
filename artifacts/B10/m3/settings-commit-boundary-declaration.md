# B10 M3 熔断后提交边界整改范围

BATCH=B10
SEQ=84,502,1079
MUTATE=src/server/crawl/task-routes.js,src/web/waterfall/BlacklistModal.vue

自动推进 F02/F03 根因整改。偏好路由接入服务端当前值合并。黑名单只有在复现同类非编辑项覆盖后纳入。保留既有调用者契约与明确导入覆盖语义。
