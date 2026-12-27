# L0 验证证据

- 状态：pass
- 开始：2026-12-27T09:01:58.467Z
- 结束：2026-12-27T09:01:58.744Z
- 耗时：276 ms
- 工作区：源工作树

## 范围

- 路径：native/Cargo.lock, native/Cargo.toml, native/examples/capture/mod.rs, native/examples/observe.rs, native/sites.tsv, native/src/bin/native-l0.rs, native/src/cache.rs, native/src/catalog.rs, native/src/crawl.rs, native/src/crawl/clock.rs, native/src/crawl/feeds.rs, native/src/crawl/feeds/galleries.rs, native/src/crawl/feeds/social.rs, native/src/crawl/protocol.rs, native/src/crawl/store.rs, native/src/desktop.rs, native/src/dib.rs, native/src/download.rs, native/src/download/files.rs, native/src/download/naming.rs, native/src/download/queue.rs, native/src/download/route.rs, native/src/download/transfer.rs, native/src/filters.rs, native/src/gallery.rs, native/src/gallery/card.rs, native/src/gallery/hotkeys.rs, native/src/gallery/icons.rs, native/src/gallery/manage.rs, native/src/gallery/manage/accounts.rs, native/src/gallery/manage/artists.rs, native/src/gallery/manage/catalog.rs, native/src/gallery/manage/drawer.rs, native/src/gallery/manage/filters.rs, native/src/gallery/manage/marker.rs, native/src/gallery/manage/settings.rs, native/src/gallery/navigation.rs, native/src/gallery/notices.rs, native/src/gallery/preview.rs, native/src/gallery/replay.rs, native/src/identities.rs, native/src/interaction.rs, native/src/interaction/hd.rs, native/src/lib.rs, native/src/login.rs, native/src/login/bilibili.rs, native/src/login/window.rs, native/src/main.rs, native/src/matrix.rs, native/src/matrix/admit.rs, native/src/matrix/clusters.rs, native/src/matrix/dedup.rs, native/src/matrix/fingerprint.rs, native/src/matrix/round.rs, native/src/matrix/strong.rs, native/src/matrix/tile.rs, native/src/matrix/view.rs, native/src/matrix/write.rs, native/src/media.rs, native/src/present.rs, native/src/raster.rs, native/src/review.rs, native/src/review/feed.rs, native/src/review/files.rs, native/src/review/marker.rs, native/src/review/misc.rs, native/src/review/moderation.rs, native/src/review/protocol.rs, native/src/review/search.rs, native/src/runtime.rs, native/src/sample.rs, native/src/sample/boundary.rs, native/src/sample/new_site.rs, native/src/simulation.rs, native/src/storage.rs, native/src/storage/credentials.rs, native/src/storage/daily.rs, native/src/storage/full.rs, native/src/storage/inspect.rs, native/src/storage/merge.rs, native/src/storage/package.rs, native/src/storage/records.rs, native/src/storage/relations.rs, native/src/storage/schema.rs, native/src/storage/snapshot.rs, native/src/storage/worker.rs, native/src/surface.rs, native/src/theme.rs, native/src/vault.rs, native/src/waterfall.rs, native/src/windows.rs, native/tests/archive/mod.rs, native/tests/authorization.rs, native/tests/combined.rs, native/tests/contracts/accounts.rs, native/tests/contracts/album_blocks.rs, native/tests/contracts/albums.rs, native/tests/contracts/append.rs, native/tests/contracts/arrivals.rs, native/tests/contracts/artists.rs, native/tests/contracts/backup.rs, native/tests/contracts/barrier.rs, native/tests/contracts/block_pages.rs, native/tests/contracts/blocklist.rs, native/tests/contracts/catalog.rs, native/tests/contracts/chronology.rs, native/tests/contracts/clipboard.rs, native/tests/contracts/closure.rs, native/tests/contracts/columns.rs, native/tests/contracts/composition.rs, native/tests/contracts/continuations.rs, native/tests/contracts/decisions.rs, native/tests/contracts/diagnostics.rs, native/tests/contracts/dimensions.rs, native/tests/contracts/display.rs, native/tests/contracts/dpy.rs, native/tests/contracts/feed.rs, native/tests/contracts/focus.rs, native/tests/contracts/folding.rs, native/tests/contracts/frozen_views.rs, native/tests/contracts/gestures.rs, native/tests/contracts/grant_scope.rs, native/tests/contracts/groups.rs, native/tests/contracts/hd.rs, native/tests/contracts/identity.rs, native/tests/contracts/inflight.rs, native/tests/contracts/layout.rs, native/tests/contracts/links.rs, native/tests/contracts/live_view.rs, native/tests/contracts/local_image.rs, native/tests/contracts/lookup.rs, native/tests/contracts/marker_actions.rs, native/tests/contracts/marker_events.rs, native/tests/contracts/mod.rs, native/tests/contracts/notices.rs, native/tests/contracts/packages.rs, native/tests/contracts/page_input.rs, native/tests/contracts/paging.rs, native/tests/contracts/panel_reset.rs, native/tests/contracts/placement.rs, native/tests/contracts/preview.rs, native/tests/contracts/progress.rs, native/tests/contracts/reader.rs, native/tests/contracts/receipts.rs, native/tests/contracts/recovery.rs, native/tests/contracts/reminders.rs, native/tests/contracts/reviews.rs, native/tests/contracts/revoke.rs, native/tests/contracts/route_limits.rs, native/tests/contracts/seeking.rs, native/tests/contracts/selection.rs, native/tests/contracts/settings.rs, native/tests/contracts/shell_state.rs, native/tests/contracts/similarity.rs, native/tests/contracts/sources.rs, native/tests/contracts/transfer.rs, native/tests/contracts/transport.rs, native/tests/contracts/viewer.rs, native/tests/contracts/watermark.rs, native/tests/crawl.rs, native/tests/crawl_catalog.rs, native/tests/desktop.rs, native/tests/desktop_fixture/mod.rs, native/tests/download.rs, native/tests/gallery.rs, native/tests/gate.rs, native/tests/latency.rs, native/tests/login.rs, native/tests/loopback/mod.rs, native/tests/matrix.rs, native/tests/originals/mod.rs, native/tests/pairs_pixels.rs, native/tests/pairs_round.rs, native/tests/parity.rs, native/tests/projection.rs, native/tests/receipts/mod.rs, native/tests/reverse_search/mod.rs, native/tests/review.rs, native/tests/review_misc.rs, native/tests/scale.rs, native/tests/static_formats.rs, native/tests/storage.rs, native/tests/storage_full.rs, native/tests/storage_package.rs
- 测试：—
- 批次：—
- 快照：—
- 浏览器：—

## 命令

- PASS git-diff-check — `git diff --check` (155 ms, exit 0)
- PASS git-diff-cached-check — `git diff --cached --check` (83 ms, exit 0)

## 独立检查

- PASS code-size

## 人工门

- 五项最高要求逐项独立核查：功能完整、模块化四子条与 20 KB、单一规则、无空判、修改空间。
- 阶段有效义务逐条审阅：seq、条件、禁止事项、例外与负例均可运行，不以结构 PASS 代替。

结构工具和脚本退出码不替代阶段/终局的业务语义审查。
