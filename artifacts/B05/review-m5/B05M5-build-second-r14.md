## §1 结论

B05M5_BUILD_REVIEW_SECOND: PASS 7 / FAIL 5

九条中七条闭合。S-03 的离页定时核证与 G-01 的当前簇身份未闭合，另有离页普通补取、重放槽顺序、重复暂存事实三条新增阻断（N-01…N-03）。八组断言红绿复现成功，相邻 689 测试仍锁定 N-01 的旧行为。全量 gate 通过，本轮增量二审 FAIL。

## §2 候选清单与 sha256

冻结范围 146 文件，其中源文件 67、用例 79。候选清单 SHA-256 `6dfc51ed4fe4c441b69b8ba8b2736f18bbe59e084092f56c0519bf7e9fa9d60a`。路径逐项排序，聚合字节为 UTF-8 的 `path<TAB>sha256<TAB>bytes<LF>`，mtime 另记 UTC。用例由指定目录内的 seq 文件名前缀及实际具名用例归属圈定，含九个无前缀文件。清单分两段。

```text
src/server/similarity/admission.js	84e130a146e0c29ea3720eb99c47acace1a641013383d9f6e0d7a97107f2f93d	1616	2026-11-21T00:09:29.002Z
src/server/similarity/cluster.js	0cb3f754f5ed4216a7db743d6a1138ca5912a601fab975592eb25a1993d3660d	6601	2026-11-22T02:03:50.445Z
src/server/similarity/comparator.js	fb152e6c6078e47e39188cd4cd6425af8f1744f1fccc120c4a663dc1f0617164	7268	2026-11-20T14:55:30.605Z
src/server/similarity/drive.js	6f63ed2da9b56692a95076ee1db2108fc39497a1c568a364c66fc52e914a4304	1142	2026-11-21T00:29:58.822Z
src/server/similarity/executor.js	abc8cce7cbbe2353db4f2d93e1421aa3a21dae0dd00984ec8a8534c2c8b977ca	1993	2026-11-20T05:16:06.766Z
src/server/similarity/pairing.js	2ef5483a04a759b142d5476eb3444fe976f618539c3f31f04feb9bc31a30dded	3736	2026-11-20T08:59:38.477Z
src/server/similarity/read.js	74d6961128d83d7876250c54b4d4f30c5fe6fceca0c6c9b66802afc0507ca9b9	650	2026-11-21T00:28:50.800Z
src/server/similarity/repository.js	b123eb2cfca3994cbd8376883eafcc12f621d84f7dd1a7b06ec0aa95ac6adb01	13529	2026-11-22T02:03:56.683Z
src/server/similarity/runner.js	5f6a1a88bf725d982222fdbe8858d6e025620bff08ee3851067925cfce33b01a	7657	2026-11-22T02:04:09.127Z
src/server/waterfall/domain.js	52e39ce4519a189044bff92b70a00aeb27e6c344b17bb8a5a95dae29cfc46894	2485	2026-11-21T08:29:45.338Z
src/server/waterfall/filter.js	f59b1c81686bcbf58ef60bae3836b63f7a3803a299c95639ae3e6f503bb6aece	3978	2026-11-20T06:25:17.351Z
src/server/waterfall/order.js	5ddd6ceb07cebb15d6858821f4bc21bead8d8620f2852664f6f5a220631805c4	2990	2026-11-21T08:29:44.181Z
src/server/waterfall/paging.js	8a8f91978fa93b368d28b93cf0080ac6d825930d4d9c4e3603cf23d0e6bb7596	1564	2026-11-15T09:46:16.026Z
src/server/waterfall/prefs.js	5f0acd3a05dfc9206edc84973d600f030a63d67a13d5a2b84abe22397e500c87	5504	2026-11-16T17:15:35.034Z
src/server/waterfall/repository.js	1576aed587a617455df646e6f36ae8b5c29cada56814ef790bbf9ae99772f0a7	13252	2026-11-21T08:30:10.655Z
src/server/waterfall/reveal.js	d0acb5c19091ac8286e62e018c4fbf2f06cdb00b6c8096d450063615d905b42b	1474	2026-11-16T17:15:01.914Z
src/server/waterfall/routes.js	cf8718f1e9ad13c90a65afff6d463cdc70bd69e1ed0d64342c45f7829c64e6c8	6043	2026-11-20T13:19:52.663Z
src/server/waterfall/snapshot.js	78104787249a767d76ba5140f007313ed77e66296f3f7ec991bc1a604dd5507a	5491	2026-11-21T06:56:07.955Z
src/server/waterfall/sort-key.js	c895497bf89703a9a0795632a85c6ff8abea758124b8d66d588fb2cff7e3287b	4515	2026-11-15T11:17:24.685Z
src/server/waterfall/view.js	620cebb4ea1de42b82fd3b7932f0ea5301d2d0923af1d40c926b4da5348888ca	4558	2026-11-21T07:00:58.482Z
src/server/wiring/similarity.js	216c7d773a922c71d60b3764e198a121b9a2ea55aaee7380d099635632cdd539	3265	2026-11-21T08:32:29.394Z
src/web/main.js	512c4f07367a818817a0c00014966f9e417e1f54c1cc52c0880be247ba3e5725	6336	2026-11-21T16:09:41.083Z
src/web/shell/ExitConfirmDialog.vue	36a77fa6d037f41b9d2c8741831acce2c64c5d725ee9160eada6f96de26e34bf	2653	2026-11-16T12:22:16.258Z
src/web/shell/PageInput.vue	0a2c65238a7b0df8c21fdbc8bcf9b151ce4b314106c1b43dcce3a3bf20933b09	5557	2026-11-16T13:30:29.200Z
src/web/shell/SettingsDialog.vue	6dce6faaaf5c448c6846b926790998ad6cdbb613a0c94c6105fa8307e65ec20d	9438	2026-11-16T20:35:34.609Z
src/web/shell/TopBar.vue	ebe3e452a54bd2925680fa5ce5fe9f7c9a8710512a3b8bf2817b86ef9944e94f	7698	2026-11-16T12:36:00.013Z
src/web/shell/TopBarActions.vue	67bf47fc00deffeeff7412b7b28017dafa784895a4a14caaf725c4a6543f3491	5818	2026-11-16T12:36:03.726Z
src/web/shell/TopBarInfo.vue	ba9bca4f06632ffbddffea93697c1adc636c375d7a118e3904f843db9151aa2b	1146	2026-11-16T12:21:46.469Z
src/web/shell/error-report.js	b3f1bc6e43b5530f7ccef9347a55bb65310031af96ca599af1258d4cd6a46403	2343	2026-11-11T04:16:48.123Z
src/web/shell/exit-flow.js	5964b155a31369a2558225ac37d3172dca81dcd0ac88ffba9a0024a609e451fb	2101	2026-11-16T12:20:59.690Z
src/web/shell/hotkeys.js	7cbf2c8703ecb84f1b681104ba356dc91341d27f667dce34d74aa776749f0e83	7138	2026-11-16T17:20:54.366Z
src/web/shell/page-input-model.js	8f2564991e42f97c8292c74a50ccafd7ab3f8a0a336dce9e4c4a1c2b6e45a2ae	1583	2026-11-16T12:24:20.729Z
src/web/shell/panel-stream.js	fa02dee6366a5079429408c81eeb8cd1cf5e0dfd723bb86a8c13fa959428eb4f	1381	2026-11-20T22:54:41.595Z
src/web/shell/routes.js	37234edd75185273f96d0e8cc9e8d4de36ff20ffc721f9f2b863db80a2374660	2968	2026-11-22T03:26:24.294Z
src/web/shell/scroll-visibility.js	9900a753aa264cff601483685d4f5e76f1a013a9f997a8367c80f56315337442	4856	2026-11-16T12:21:23.316Z
src/web/shell/store.js	bd49ba9160398adefe5596857862c057a40cd5eaba2f969c5a50c7efbd6acfb9	15633	2026-11-21T06:09:49.453Z
src/web/shell/stream-wiring.js	d1a2a90bd057be390fcb1c186471a64ff0657e481db23bee50e767e564a73203	1501	2026-11-21T12:34:20.840Z
src/web/shell/theme-state.js	8c6c9f3ad380332dd4b17d225d5b970cb0717948fa277ba6b512f2f009746ba1	2103	2026-11-16T12:20:35.567Z
src/web/shell/theme.js	addac1d540825030efaa3c1901803f5d42a8912f978374a4b384f5a10ab13533	2231	2026-11-16T17:20:58.406Z
src/web/shell/tokens.json	526b941c65113e7da51412db8b5d9d30af707076ee20b2d33ea821bb25238ca1	2967	2026-11-16T17:48:32.216Z
src/web/shell/topbar-model.js	5761ad00d34b0802272c72d87d54a3557a7c0a6e1f3f9cab3be5b113b03131c6	2573	2026-11-16T12:20:10.160Z
src/web/waterfall/BlacklistModal.vue	9849940d820bda35b227ec8c68c15d4ef439d21ac85280d2803498f1e6e35463	8730	2026-11-16T05:27:25.624Z
src/web/waterfall/CardActions.vue	246eb26bade78739c1e16015749c40310f55534cc3a2c724c1ec8398e5135acd	4172	2026-11-15T17:17:51.567Z
src/web/waterfall/CardContextMenu.vue	d95aad865ae2c140eca068d7d6c5b7960a4f6722214c18093b2bc886609ff426	2898	2026-11-20T09:12:50.852Z
src/web/waterfall/DpyAction.vue	41c7a768c1cdd08e94d618ceacb409eac4489cea187459fc69419fd4e50b5628	1089	2026-11-20T15:06:21.198Z
src/web/waterfall/DpyConfirmDialog.vue	84d0d8382ffb8eb4a5f3f4f90137fbf2adcea9eb21f9970df7c2ebe7df14e881	1462	2026-11-20T06:29:54.403Z
src/web/waterfall/PreviewDialog.vue	5d4743e070c35829266b728789dc1cb1164e0b558359c714ca4a10931b1a015e	10322	2026-11-16T19:25:42.551Z
src/web/waterfall/PreviewImage.vue	e0162db6347909498c6d4e6af95c01f9e4174d79a2c950cc4720865030085c51	7812	2026-11-16T23:31:46.758Z
src/web/waterfall/PreviewToolbar.vue	3e47c75f7da6be8ff13677b8cd12f6f1733b04ec8de7c731788b7b7ac2495bdb	6337	2026-11-16T17:20:24.041Z
src/web/waterfall/ViewFilterControl.vue	dabc5b90b768fdfe3ab6708f0bb53b8b4ef52718c1a9cce5ad8d4156da98fb8b	2023	2026-11-15T14:35:04.150Z
src/web/waterfall/WaterfallCard.vue	721d59ee3e741d435c3e233c3e7ee89a408adbc2e1af40e78b437edb00f6c221	4022	2026-11-16T17:21:30.225Z
src/web/waterfall/WaterfallMasonry.vue	d6be91c5feedc022b0a5472703706dcad5b09667b357daa201d7c295aefeb6ec	5039	2026-11-20T09:12:45.155Z
src/web/waterfall/WaterfallPage.vue	7b21502909905aac8175ce126ac4b91652b920a33a9cc5187cddda33a4237a34	18698	2026-11-21T12:34:24.048Z
src/web/waterfall/completion-refresh.js	8b2edcc3b36b10180b0f932fab64892860366c6398c6aa9fc3629944414a96f1	977	2026-11-21T08:34:37.171Z
src/web/waterfall/dpy-api.js	912d437b5028efc9c3510e73b3a7f094d53f83a56f3ec38b6117495951622c85	830	2026-11-20T15:06:18.770Z
src/web/waterfall/dpy-model.js	f36bc69e820a83c62860ca85ad90dc764454110194f49cddde6f9bea7e0ac117	253	2026-11-20T06:29:43.467Z
src/web/waterfall/external-links.js	2881d9f8bed9c8574e90945f0e1601c96550bbe5d2d77044572f95d2d740aaa1	2934	2026-11-16T17:37:39.913Z
src/web/waterfall/layout-model.js	8159288a6c2ac7fd3ab7013ea29653f9fb673c099f0be5e2c82ee2a273e64304	4060	2026-11-16T04:42:28.466Z
src/web/waterfall/page-navigation.js	ae13c9fd6f61dab551e4876da1a487815a976ae69061e11ce679a737dc56b786	3313	2026-11-20T15:22:43.557Z
src/web/waterfall/preview-model.js	94bbde49f9e125dc5f6fa66ea8d321ede77399ae9bcdd6384f0d80a011d47faf	5058	2026-11-16T17:53:53.648Z
src/web/waterfall/refresh-channel.js	1bf85f24bd0228b2245270eaed3411e7f044a91cfd53716d54ba90287f21a32b	2523	2026-11-21T08:34:01.034Z
src/web/waterfall/similarity-api.js	fe2cc7b0cc84490ab79da189cbf16fbad353e84483d6afd363133add27f4d3eb	1075	2026-11-20T15:06:17.558Z
src/web/waterfall/similarity-model.js	23f58af7946cf65e87b330decf3d6653932b75cee1db84c9cf9c4dbb1870663a	1298	2026-11-22T03:21:18.618Z
src/web/waterfall/similarity-session.js	ee212d711beb5259e5ed04b0c5cd7bb2b527eca165ce0684a95e07388a5d1bfa	18364	2026-11-22T04:19:01.394Z
src/web/waterfall/tag-cn.js	cbb2dd0c14d11101279ce35ca66c6ffb9c92ffa9be11fdaf029a3f51549cade3	976	2026-11-16T17:19:23.940Z
src/web/waterfall/view-anchor.js	87a42f965179fb013b6ab0ddd7a81c72f73212b3b6a5c19064121a9a44c94306	762	2026-11-21T05:02:24.976Z
src/web/waterfall/waterfall-model.js	9fee53372220d64ccad82f5eb319a1d64fad80373e280906b2c895eebfcd465c	4665	2026-11-20T22:19:08.846Z
tests/integration/similarity/683-entry-drive.test.js	142d042b7df03e3b0a062515cf4ddccc37f37a773418269a3445dd5f913a8fbb	2720	2026-11-21T08:33:40.110Z
tests/integration/similarity/684-round-complete-once.test.js	555e3f6588f57286987e40a3606f011d19f92ce59d07a20f4de9e98478fb7538	7611	2026-11-21T08:30:36.221Z
tests/integration/similarity/688-order-projection.test.js	b78ee15cad44ecdab6a7bdb78112ca56052ed52a24643a7f95e0c02a1f5cad6c	4500	2026-11-21T09:03:49.923Z
tests/integration/similarity/689-http-sse-contract.test.js	7067e6c4edbf2b33ff099c76fa360f051a69c1f390711643666647878df2f34b	11193	2026-11-22T05:00:42.769Z
tests/integration/similarity/689-reorder-scope.test.js	315e76963fb6e88b437b0371fac57c85c649957f7eff410f56e7af371c0adf28	9101	2026-11-21T08:35:11.541Z
tests/integration/similarity/689-stale-round-snapshot.test.js	d615770eb0a35f67d4121a5f0e64e621862618996bb1597d32d2caf9a92d4656	4350	2026-11-21T08:33:38.864Z
tests/integration/similarity/round.test.js	507c4ddf69fde6bbb2180788552fc305ba54bc4652499f81313e07f322df4927	3430	2026-11-21T08:33:37.505Z
tests/integration/waterfall/683-admitted-pages-identity.test.js	8ee72e4f244109005b344a073a62793aa6e7c0b02c8bc8d733fbf62d42cf956b	5890	2026-11-21T08:30:23.620Z
```

```text
tests/integration/waterfall/683-artist-of-crawl-work.test.js	a04a2311f7356feb89136763a64f74b55517147c2dfc203ffca216200033726b	6954	2026-11-21T08:32:13.261Z
tests/integration/waterfall/684-baseline-entry-points.test.js	fde063f01b0e1d46f4d9c546824d127284897d9afab08ddaab2c72924288e788	6697	2026-11-22T02:04:18.888Z
tests/integration/waterfall/684-cold-start-baseline.test.js	8accb727fcf71b7ee666d83f2cbb88cbb6fc2e2f4bb4efa42234db9eb9c32e85	17028	2026-11-22T02:14:15.858Z
tests/integration/waterfall/684-shared-cursor-broadcast.test.js	e634cbd00717187171a158ddcb5e23bf9e5d490d1712a1c2f6dd63d2ec5f0d04	4788	2026-11-21T16:27:34.515Z
tests/integration/waterfall/684-single-waterfall-assembly.test.js	5e2a1589de8cbd829b0970f91fe7de709a332404b58b11ec4a195af78325972b	2399	2026-11-20T15:08:34.088Z
tests/integration/waterfall/689-reorder-ignore-page.test.js	1941ac8963537af10a543626308917263b6eb6b7e9147372764dad92b147683e	6256	2026-11-21T16:17:50.298Z
tests/integration/waterfall/756-recovery-filter.test.js	933d30e7ce68c5709341f3361793f643ccc97dd5581f5db2b5bd35cce48a6e8f	6709	2026-11-21T09:44:11.030Z
tests/integration/waterfall/cluster-order.test.js	a03e5e54a3bea42938776c7e518a07172435847a130e56b6af62766c7349aae6	3758	2026-11-20T15:06:55.522Z
tests/integration/waterfall/dpy-filter.test.js	634d1d0215336a1a04f6a8c757cfdc5cbf8714e3cddd190784d8587ff755e134	2766	2026-11-20T15:06:54.447Z
tests/unit/similarity/676-cluster-pages.test.js	47ceaba0b8ef3113513638ab6e444d213b32f585ee3f4f850e140320588deda7	736	2026-11-20T08:03:11.382Z
tests/unit/similarity/676-cluster-persist.test.js	284edf2e75e03dfd0446928864550e38496db8d89d4f76ee6f5cfdc7b88d4f45	2875	2026-11-20T13:27:53.883Z
tests/unit/similarity/677-cluster-time.test.js	f38a9d1396d8efd06230e4523cb295f35f5d231c5e674af5aedf5997e6960b27	583	2026-11-20T08:03:12.434Z
tests/unit/similarity/678-cluster-old-only.test.js	1965730bc01f0647abe24a4f397e79c78f5e9094f0d1d6201a83b5c040188a87	514	2026-11-20T08:03:13.611Z
tests/unit/similarity/679-cluster-visibility.test.js	530b2dc44497278e69c9f55d54f275da0c6182cd2a8f4ada6e149243c65c945f	763	2026-11-20T08:03:14.722Z
tests/unit/similarity/680-cluster-order.test.js	17ad43c119e5036af50bec1506b70ecbd93805df9475ef79b786b274db09874f	1007	2026-11-20T08:03:15.777Z
tests/unit/similarity/680-cluster-placement.test.js	f7921406c23c2bede154f78a578dd0eca9180a7265ab1df530ef5fadbc5e9bbd	2614	2026-11-20T13:10:38.321Z
tests/unit/similarity/681-comparator-immutable.test.js	0eb9cfa9491a7b47ee1b9ff0066946b9c1a9302d0c5fe6eeefb81962175f49fc	1625	2026-11-20T14:52:20.178Z
tests/unit/similarity/681-comparator-production.test.js	ecd55ada7eb8f9e4dbdb0013fa02c4cc9a227bdf027fd4ef4538cf25b75b0e31	2947	2026-11-21T08:30:32.883Z
tests/unit/similarity/681-comparator-surface.test.js	e2412aa211fadd0344db21c57e41c4733d380d601ba95328cb1eb8d5b3df0716	837	2026-11-20T14:55:23.766Z
tests/unit/similarity/682-cluster-e2e.test.js	dc0fa0600f95ca0d9bc1e478f1c3460b64bea85708647fba03d42b4b2d0b7101	785	2026-11-20T13:12:40.073Z
tests/unit/similarity/683-admission-outcome.test.js	204f339a213e20de72a5ba0e0f81afc22811dda77667eab8738a479a42d9023c	1182	2026-11-20T09:00:20.671Z
tests/unit/similarity/683-extension-settle.test.js	d7e877e65e39d50dfc91b914cae24e5172c2af20577f4a07304b99cd84bf747e	4271	2026-11-21T08:33:34.960Z
tests/unit/similarity/683-runner-null.test.js	ff9e18754212ed1da594a896c34afb99118a28a9791a85dcbd37e33134453f52	1762	2026-11-21T08:30:34.981Z
tests/unit/similarity/684-artist-settle.test.js	4e3aea739c1dea8f5080cce1287efd94010fa6e8ce894d1737812e9b3d56c234	2783	2026-11-21T08:30:33.946Z
tests/unit/similarity/684-live-cluster-projection.test.js	6553f6925c8f65696e7275de477df89dedb22fdf939b232becec6eb06e80ea08	2218	2026-11-21T08:33:19.137Z
tests/unit/similarity/684-live-group-event.test.js	686169b39dee736ec4fd45a1ef5b3e3c7e4e9d3b95ceceaedc34f64c2d4203b6	5479	2026-11-22T02:02:36.040Z
tests/unit/similarity/684-round-complete.test.js	8310b2d89c7c8c30aea740b8c9e71eb20e3fad6958b51df079cd2917e64e92f9	893	2026-11-20T13:26:10.185Z
tests/unit/similarity/684-run-pending-idempotent.test.js	6f73a2ae38f1bb1cbc9f283b4814cd33ad83a31247aa379de30d318ea83c0144	2224	2026-11-21T08:33:36.226Z
tests/unit/similarity/685-pair-reuse.test.js	80afd0910208acb267762da2e5bd2ccb793d31e5bd9a7b91223349ada3cff816	1504	2026-11-20T08:59:26.027Z
tests/unit/similarity/686-crawl-settle-drive.test.js	1ac5a4153c78c18910c3410f5b19f3e3cc05e62c072128dfda1b923093d96006	4903	2026-11-21T08:33:31.201Z
tests/unit/similarity/686-round-admission.test.js	412560ff54478624f26264079d10503025b2020d942fb71d195702931c2d1ada	754	2026-11-20T08:03:17.931Z
tests/unit/similarity/686-running-scope-single-source.test.js	fc7b4cbd293d3827e7de3257ea2635570480bb07e2f0cf6267adc3566a5b7632	2917	2026-11-21T08:33:33.811Z
tests/unit/similarity/687-resume-drive.test.js	fbc4f3ac49e8bfb91a52dfc43fbf3afb7fcb474a9f9354285a4069454d92d2e2	2222	2026-11-21T08:33:32.615Z
tests/unit/similarity/687-round-resume.test.js	144c67640c1c440891d8d02ac80e52142a3592420ef5c79a01cfea0e62f8708a	865	2026-11-21T08:33:15.862Z
tests/unit/similarity/688-order-change.test.js	2f42d294342ec3054473428f6ddf68aec91996c6da094ea821abee679df1fde5	5059	2026-11-21T08:33:12.601Z
tests/unit/similarity/689-reordered-strict.test.js	14cd2654636c2d49504cb67d0e657819f0831408ced958bc1c28bc039aaa5cd3	5792	2026-11-21T08:33:09.305Z
tests/unit/similarity/689-round-reorder.test.js	8df446068a8cb9b7fef6e4c247d4522fbe49b5b181241a26d1224d8d6a16e77f	1115	2026-11-21T16:20:00.284Z
tests/unit/similarity/cluster.test.js	89374d92d23b52d9ecc4e8ac3d59e6c8e977ec67ca5ea092b759c223929eaf0b	2535	2026-11-20T13:12:39.067Z
tests/unit/similarity/comparator.test.js	9b18c425216ba5c5cfbe3ceab0a2215b42e2821b1d00a7b76f2a674a401c3c03	2252	2026-11-20T06:37:18.033Z
tests/unit/similarity/pairing.test.js	3d28a6357261dcf48ee1be66257f92ab6ea75082b942997d82cc669ede53a70d	1612	2026-11-20T05:17:40.077Z
tests/unit/waterfall/1041-apply-result.test.js	04b972a6d0515be62083fa63bfd4c80b264e62b58442a5ffd2f24341860c8979	3399	2026-11-22T05:00:42.765Z
tests/unit/waterfall/1041-complete-once.test.js	088b3b2e6090bba5c99a12772db566c7055430d99d3bf6207f1ed3163f6c2a36	1503	2026-11-21T16:17:47.067Z
tests/unit/waterfall/1041-cursor-prefix.test.js	ecacfbf8fe6e0cd00abfdc6747aac9cb9f60df5d6a8949d5d56bed3670f1eb2a	19379	2026-11-22T05:00:42.766Z
tests/unit/waterfall/1041-session-entry.test.js	289c844c4791230bd933f97c6140e82868dbfb19a538547d9ac8b8d466489d84	2965	2026-11-21T16:17:45.998Z
tests/unit/waterfall/1041-verify-retry.test.js	54668959e639816f2c3fb7d59c6d9bf10352b307d3507fd5635e62e013ee62cf	9156	2026-11-22T05:00:42.767Z
tests/unit/waterfall/1068-out-of-scope.test.js	ad78792d0824d4ac8a0799f28a364d5bee60b68565183bb7c1978080aec10cb6	929	2026-11-20T15:03:15.131Z
tests/unit/waterfall/683-start-no-poll.test.js	63552acc89c9babc096b3710f97f64ce626d908ffaf13bfde9ebb2cc91cda711	1579	2026-11-20T15:34:40.906Z
tests/unit/waterfall/684-batch-continuation.test.js	58a527e44395c1b3e932291ff80784a88b75289feba9d873f3ce164964ed536a	5248	2026-11-21T19:07:09.042Z
tests/unit/waterfall/684-recovery-entry.test.js	32fad12a5792d524a9b26f864575e1bc01560a727f3b90429196437ddfb11081	4462	2026-11-21T12:36:45.134Z
tests/unit/waterfall/684-retry-slot.test.js	83fca8ab81105be6871e9a1fd9d6724f15a7922c7b468f2038faa97d21f82769	2732	2026-11-22T02:26:12.393Z
tests/unit/waterfall/684-single-broadcast.test.js	aed365e86f94c2697b7e2ee96d8df733cf4cacc73d650a4a4ad7e1f07533667d	4250	2026-11-21T16:31:09.361Z
tests/unit/waterfall/688-page-identity.test.js	c1fe265b4b69cfa68879e08592b89f40291a77c010f1be656b0debabca18ad9f	1672	2026-11-20T14:54:11.348Z
tests/unit/waterfall/688-session-scope.test.js	d2d058d7b444fdc03493f2d5406015869780f5f2909d9c67c568655950cdc483	2755	2026-11-21T19:08:12.431Z
tests/unit/waterfall/689-notify-before-view.test.js	43f308e4eb02a62ee1f30255fb800d3805dfa1f90f0d0e37c060d7180350893f	7167	2026-11-22T04:18:48.224Z
tests/unit/waterfall/689-page-navigation.test.js	28a24db25e0497ec65601e4e8a210cf096f9388226920872c51a7e821221fe29	4738	2026-11-20T22:20:27.547Z
tests/unit/waterfall/689-reorder-fact.test.js	3c89e2a3a10c69d59c93e4820e9b3c31e9082dfe7a4773e8711bc793ec014bf9	3286	2026-11-22T03:22:04.565Z
tests/unit/waterfall/689-similarity-read-face.test.js	0c2138785d6123003634ec9099151d191f1b9e126583f522025538a5b80dd6b6	1240	2026-11-20T19:30:01.769Z
tests/unit/waterfall/boundary-filter.test.js	7860516465a8c8150431ba0d5f320f051a560f8fcb1aa751f11c91b0dba97e03	3020	2026-11-20T06:19:00.550Z
tests/unit/waterfall/similarity-model.test.js	835eed01e567b23536f667cd2fdd395237407a23f639f7e7b2605f4b63ccdbc0	1458	2026-11-22T03:21:32.784Z
tests/unit/waterfall/similarity-session.test.js	6b8f980f37d7bc8b327280571c71fbb809d6fcdf0cf436a0756af099eb114fc2	5622	2026-11-22T03:26:54.828Z
tests/unit/web/1041-stream-wiring.test.js	e9a426b318bcdf04dbe8ed93b3ec8ccc0743f6659871460cac6ed899fb0547f2	2747	2026-11-21T12:33:42.539Z
tests/unit/web/1068-selection-wiring.test.js	019e7c78062638ad6b2622d32c93b3667d964cdf8b47e854e3cbb94a9c635261	6192	2026-11-22T05:00:42.768Z
tests/unit/web/675-artist-scope.test.js	3aea97f443713bf51a72a8213669d5c9ef8091f77bbb4637268f3c32f0684e72	2665	2026-11-20T13:12:42.119Z
tests/unit/web/681-comparator-constants.test.js	4a2986f7b3ed4ecf91d180fb28e98d5bc99c8d527024b24c0f1621ddcb0c2f1b	745	2026-11-20T08:03:55.818Z
tests/unit/web/681-comparator-vectors.test.js	0d4416b6b4a1ea4429155a014685608d27359a6184f2fbb249f6072f4bdf0cac	600	2026-11-20T07:37:43.876Z
tests/unit/web/688-completion-refresh-race.test.js	d0b96ac9048cc75179a6c3128aff7b01ffcb8d02c21796db74478b1399692e79	7866	2026-11-21T08:35:37.052Z
tests/unit/web/688-refresh-body.test.js	0b4278f831a7c8012ef1a62df6f70b7550e0bc286058c2a0ec3fba59a32cd35f	3661	2026-11-21T08:44:07.263Z
tests/unit/web/689-document-reorder.test.js	6aad7d5acdd2d4e2c9bde06222c433b989d0a3d10ef49fd655c1d62aa038aec5	5340	2026-11-22T05:00:42.768Z
tests/unit/web/689-notify-sink.test.js	2cb67831aafe7f7cff4a8e9b78a52a4bcf36dc210a6024d726182eea5d49c821	1221	2026-11-20T14:53:05.821Z
tests/unit/web/752-dpy-model.test.js	acafd6c42be492f2fc6d51928e2893ca94f39a7749fe5a76a06290c722b8d33e	465	2026-11-20T08:03:38.070Z
tests/unit/web/754-dpy-client-boundary.test.js	6a1fb215a1edf6007361ab9eb92ea21ab8a9b8c19eb35f77f158f4962aa02d77	1368	2026-11-20T15:06:08.525Z
```

后段复跑前再取同口径清单，146 个路径、SHA-256、字节、mtime 全部逐项相同，聚合 SHA-256 仍为 `6dfc51ed4fe4c441b69b8ba8b2736f18bbe59e084092f56c0519bf7e9fa9d60a`。

## §3 九条复判

以下会话探针均从仓根运行 `node --input-type=module -`，直接导入候选 `createSimilaritySession` 与 `createStreamHandlers`。用内存存储记录写入，用录制型计时器保存回调与毫秒数，SSE 走生产 JSON 分发器。列出可复演的输入与输出节录。

### O-5 · 闭合

:692 规定「都只调它，不设第二条推进路径」。selection 与 mount 是同一函数的两次合法调用。旧请求数没有独立约束。初始游标 4，未读 [5,6]，并行执行 selection、mount、SSE(R6)、open，视图成功。实得 `GET=[6,5] notices=[[1,6,6],[1,5,5]] writes=[["similarity_cursor_1","6"]]`。同输入令 R5 核证失败，实得 `GET=[6,5,5,5,5] notices=[[1,6,6]] writes=[]`。晚轮的已到达事件可以先交付，水位没有越过 R5。入口共同调用 `flush`，每轮仅一次交付。

### D-01 · 闭合

:692 的每画师待办与游标。选中 [1,2]，selection 发起双基线，画师 2 的 GET 返回未完成 Promise，送画师 1 的 R1 事件，等待其结果后才释放画师 2。释放前实得 `since=[[1,null,1],[2,null,1],[1,0,20],[1,1,20]] notices=[[1,1,1]] writes=[["similarity_cursor_1","0"],["similarity_cursor_1","1"]]`。画师 1 的通知和游标已完成。

### S-03 · 未闭合（阻断 S-03）

:689／:692④ 首次 `attempts=0`，且「无挂载订阅者时定时器暂停、列表保留」。装有视图时，分别令首次核证失败和视图返回 false，两者都登记 `timers=[[5000,true]]`。直接在离页时使核证失败，实得 `GET=[1] timers=[[5000,true]]`；另在已挂载的核证失败后取消最后一位订阅，原定时器仍活跃。手动触发到期回调后实得 `GET=[1,1] timers=[[5000,true],[10000,true]]`。两种离页输入期望无活跃定时器且无定时重取，回挂由 flush 重放保留的槽。

### G-02 · 原反例闭合，普通批次的新增回归见 N-01

:689 规定「先调 notify…（离页也执行），再向已挂载页发 applied」及「无挂载页/刷新失败/未提交不回滚完成事实与 notify」。游标 0，送 R1，核证同一轮 completed。无订阅者 `GET→notify`。视图 true、false、抛错三态均 `GET→notify→applied`。四组首趟各 `notices=[[1,1,1]]`，再回挂或恢复视图并调用 flush，均仍只有这一条通知，且 R1 核证 GET 不重复。

### G-03 · 闭合

:688／:692①。空存储、选中画师 1、挂载视图，基线返回 1，普通批次从 1 读到 R2。独立 mount 或真实 open 均实得 `since=[[1,null,1],[1,1,20]] GET=[2] notices=[[1,2,2]] writes=["1","2"]`。首次 open 的基线读取抛错，第二次同入口实得 `since=[[1,null,1],[1,null,1],[1,1,20]] notices=[[1,2,2]]`。独立 SSE(R2) 无游标实得 `GET=[2] notices=[[1,2,2]] writes=[]`，即时处理待办，没有把实时分支当作游标写入路径。

### G-04 · 闭合

:687／:692① 要求返回同 roundId 且 completed。存储游标 0，事件请求 R1，核证返回 `{roundId:2,status:"completed",completedSeq:2}`，实得 `GET=[1] notices=[] writes=[] timers=[[5000,true]]`。同身份对照见 G-02。

### O-1 · 原冗余已删除，现有多槽的顺序违例见 N-02

最高要求 4，:689／:692④。`rg -n '\.sort\(' src/web/waterfall/similarity-session.js` 退出 1、无输出。读当前入槽、队首和出槽操作，未见替代空转。独立双轮探针确认本次消费与视图分离后出现了真实多槽，升序不再是 r13 的单元素恒真命题。

### G-01 · 计数通过，当前投影身份未闭合（阻断 G-01）

:685 要求事件 id 可在本轮当前簇集合解析，并直接引用 :287 的 `{id,members}` 单一判据，纯重入不得重写既有组身份。命令 `node --input-type=module -`，真 SQLite、生产 repository/executor/runner，所属抓取轮保持未结算。分别播种 2 张卡（1 个匹配对）和 4 张卡（2 个独立匹配对）；第一次推进后 GET 同一读面，再原样推进一次并 GET。

```text
G01 {"n":2,"before":0,"after":["c1"],"first":[{"id":"c1","count":1,"resolves":true}],"unchanged":["c2"],"kinds":["similarity-started","similarity-group"]}
G01 {"n":4,"before":0,"after":["c1","c2"],"first":[{"id":"c1","count":2,"resolves":true}],"unchanged":["c3","c4"],"kinds":["similarity-started","similarity-group"]}
```

首次事件计数分别等于 1、2 个当前簇。纯重入无新组事件但重发了主键，延迟读取已经发布的事件时无法在仍 running 的当前集合解析该 id。期望相同投影保持同一组身份。

### G-05 · 闭合

最高要求 4、5。`rg -n '\bsimilarityRounds?Url\b' src tests` 退出 1、无命中。`rg -n '/api/waterfall/similarity/rounds?\?' src/web` 只返回 `similarity-api.js:5,12` 两个实际请求，各路由一处。原条属结构要求，:687／:692 指定这两个活动读面。

<details>
<summary>可复制探针：O-5、D-01、S-03、G-02、G-03、G-04 与 N-01</summary>

在仓根将下段作为 UTF-8 stdin 送入 `node --input-type=module -`。

```js
import {createSimilaritySession} from './src/web/waterfall/similarity-session.js';
import {createStreamHandlers} from './src/web/shell/stream-wiring.js';
const turn=()=>new Promise(r=>setImmediate(r));
const event=(a,r)=>({kind:'similarity-complete',artistId:a,roundId:r});
const fact=r=>({roundId:r,status:'completed',completedSeq:r,reordered:true});
function fixture({selected=[1],initial={},rounds=[],fetchRound,fetchSince,view}={}){
 const trace=[], notices=[], writes=[], timers=[], values=new Map(Object.entries(initial).map(([a,c])=>['similarity_cursor_'+a,String(c)]));
 const save=[globalThis.setTimeout,globalThis.clearTimeout]; let select;
 globalThis.setTimeout=(fn,ms)=>{const t={fn,ms,active:true};timers.push(t);return t;};
 globalThis.clearTimeout=t=>{t.active=false;};
 const session=createSimilaritySession({selectedArtists:()=>selected,subscribeSelectionChanged:cb=>{select=cb;},
  storage:{getItem:k=>values.get(k)??null,setItem:(k,v)=>{writes.push([k,v]);values.set(k,v);}},
  fetchRound:async(a,r)=>{trace.push(['get',a,r]);return fetchRound?fetchRound(a,r):fact(r);},
  fetchSince:async(a,c,l)=>{trace.push(['since',a,c,l]);return fetchSince?fetchSince(a,c,l):{rounds:c==null?[]:rounds.filter(r=>r>c).slice(0,l).map(fact),nextCompletedSeq:rounds.at(-1)??0};},
  notify:d=>{trace.push(['notify',d.artistId,d.roundId]);notices.push([d.artistId,d.roundId,d.completedSeq]);}
 });
 const addView=cb=>session.subscribeApplied(async()=>{trace.push(['applied']);return cb();});
 let off;
 if(view)off=addView(view);
 const handlers=createStreamHandlers({session});session.start();
 return {session,trace,notices,writes,timers,off,addView,select:()=>select(),mount:()=>session.flush(),open:()=>handlers.open(),
  send:(a,r)=>handlers['waterfall-changed']({data:JSON.stringify(event(a,r))}),
  dump:label=>console.log(label,JSON.stringify({trace,notices,writes,timers:timers.map(t=>[t.ms,t.active])})),
  stop(){session.stop();[globalThis.setTimeout,globalThis.clearTimeout]=save;}
 };
}
for(const mode of ['no-view','pass','fail','throw']){
 let ok=false;
 const e=fixture({initial:{1:0},rounds:[1],view:mode==='no-view'?null:()=>{if(mode==='throw'&&!ok)throw Error('view');return mode==='pass'||ok;}});
 await e.send(1,1);e.dump('G02-'+mode);
 ok=true;if(mode==='no-view')e.addView(()=>true);
 await e.mount();e.dump('G02-restored-'+mode);e.stop();
}
for(const mode of ['mount','open','realtime','retry-open']){
 let calls=0; const e=fixture({rounds:[1,2],view:()=>true,fetchSince:(_,c)=>{if(c==null){calls++;if(mode==='retry-open'&&calls===1)throw Error('baseline');return {rounds:[],nextCompletedSeq:1};}return {rounds:[1,2].filter(r=>r>c).map(fact),nextCompletedSeq:2};}});
 if(mode==='realtime')await e.send(1,2);
 else if(mode==='mount')await e.mount();
 else {await e.open();if(mode==='retry-open')await e.open();}
 e.dump('G03-'+mode);e.stop();
}
{
 let release;const block=new Promise(r=>{release=r;});
 const e=fixture({selected:[1,2],view:()=>true,fetchSince:(a,c)=>{if(a===2&&c==null)return block;return {rounds:a===1&&c===0?[fact(1)]:[],nextCompletedSeq:a===1&&c===0?1:0};}});
 const pending=e.select();await e.send(1,1);e.dump('D01-B-pending');release({rounds:[],nextCompletedSeq:0});await pending;e.stop();
}
for(const mode of ['mounted-verify','mounted-view','offpage-verify','unmount-after-verify']){
 const e=fixture({initial:{1:0},rounds:[1],view:mode==='offpage-verify'?null:()=>false,fetchRound:(_,r)=>mode==='mounted-view'?fact(r):null});
 await e.send(1,1);e.dump('S03-first-'+mode);
 if(mode==='unmount-after-verify'){
  e.off();e.dump('S03-unsubscribed');const timer=e.timers[0];if(timer?.active){timer.fn();await turn();await turn();}e.dump('S03-after-due');
 }
 e.stop();
}
{
 const e=fixture({initial:{1:0},rounds:[1],view:()=>true,fetchRound:()=>fact(2)});
 await e.send(1,1);e.dump('G04-wrong-round');e.stop();
}
for(const mode of ['normal','gap']){
 const e=fixture({initial:{1:4},rounds:[5,6],view:()=>true,fetchRound:(_,r)=>mode==='gap'&&r===5?null:fact(r)});
 await Promise.all([e.select(),e.mount(),e.send(1,6),e.open()]);e.dump('O05-'+mode);e.stop();
}
{
 const e=fixture({initial:{1:4},rounds:[5,6]});
 await e.open();e.dump('G02-offpage-first');await e.open();e.dump('G02-offpage-again');e.stop();
}
```

</details>

<details>
<summary>可复制探针：G-01</summary>

同样用 `node --input-type=module -`。

```js
import {DatabaseSync} from 'node:sqlite';
import {migrate} from './src/server/db.js';
import {createSimilarityRepository} from './src/server/similarity/repository.js';
import {createPairExecutor} from './src/server/similarity/executor.js';
import {createSimilarityRunner} from './src/server/similarity/runner.js';
for(const n of [2,4]){
 const db=new DatabaseSync(':memory:');migrate(db);
 const repo=createSimilarityRepository(db);
 const events=[];
 const cards=Array.from({length:n},(_,i)=>({workId:i+1,pageKey:null,qualifiedNew:+(i%2===0)}));
 const executor=createPairExecutor({repository:repo,metricsOfPair:async(a,b)=>[a[0],b[0]],comparePair:([a,b])=>Math.ceil(a/2)===Math.ceil(b/2)?'match':'no_match',factsOf:async p=>[p.workId,p.peerWorkId].map(workId=>({workId,pageKey:null,cover:Buffer.from([workId]),coverState:'ready'}))});
 const runner=createSimilarityRunner({repository:repo,executor,publish:x=>events.push(x),cardsOf:()=>cards,orderOf:()=>[],relatedRoundOf:()=>1,roundSettledOf:()=>false,warmAdmitted:()=>{}});
 const id=runner.startForSelection([7])[7];const before=repo.listClusters(id).length;
 await runner.runPending({artistId:7});const after=repo.listClusters(id).map(x=>x.id);
 const first=events.filter(x=>x.kind==='similarity-group').map(x=>({id:x.clusterId,count:x.clusterCount,resolves:after.includes(x.clusterId)}));
 await runner.runPending({artistId:7});const unchanged=repo.listClusters(id).map(x=>x.id);
 console.log('G01',JSON.stringify({n,before,after,first,unchanged,kinds:events.map(x=>x.kind)}));db.close();
}
```

</details>

## §4 用例改动合法性

### 断言 ①—③

以下「:689 A」指「先调 notify…离页也执行，再向已挂载页发 applied」，「:689 B」指「无挂载页/刷新失败/未提交不回滚完成事实与 notify」，「:692③」指「游标推进只有一个函数、一条规则」且仅按已解决的升序前缀推进。

| 位置 | 旧义及原文冲突 | 新覆盖与夹具 |
|---|---|---|
| ① `689-http-sse-contract:219–223` | 旧 `unwatchedNotified=[]` 与 :689 A、B 冲突。 | 精确核对通知轮号 [77]，未把一次放宽为至少一次。但 :218 把「零订阅」直接等同「零写入」，而同测试已建水位 0，且补取可返回 seq5。视图未挂载不是 :692③ 排除批次的条件，这条保留断言实际维护 N-01。|
| ② `1041-apply-result:45–46` | 旧零写入和零通知分别与 :692③、:689 B 冲突，前提是服务端批次列出已核证的轮。 | 精确单写 seq5，通知 [1]，恢复后数量仍 1。夹具由恒空改为真实升序读面形状，属于必要输入，未通过假推进掩盖缺口。|
| ③ `1041-apply-result:68` | 旧抛错后零通知与 :689 B 冲突。 | 新精确 [2]，仍由真实抛错回调触发；对首次交付义务不减弱。重放不再通知另由 ②／⑥ 验。 |

### 断言 ④—⑥

| 位置 | 旧义及原文冲突 | 新覆盖与夹具 |
|---|---|---|
| ④ `1041-cursor-prefix:133–148` | 旧 R1 视图失败后零通知、水位 0、重载补 [1,2]。:689 B 表明 R1 已核证且不撤回，:692③ 允许批次完成 R1 后写 1。 | 新精确首条 [1]、水位 1、应用一次。次事件未取 R2且水位仍 1，重载只补 [2] 并到 2。原「后轮不得越过」行为仍有精确断言。旧位置 :133 是 `notified=[]`，一审使用的 `[1,2]` 来自另一时点的重载期望。|
| ⑤ `1041-verify-retry:88–89` | 旧零通知、零游标与 :689 B、:692③ 冲突。 | 新精确 [2]、唯一写 3。夹具可返回未读完成轮；恢复后应用累计 2，重复事件仍是 2。测试继续能发现重复通知、重复应用或第二次写入。 |
| ⑥ `1041-verify-retry:182` | 旧视图失败不通知与 :689 B 冲突。 | 新精确 [该轮]，定时重放后数量仍 1，应用次数 2，持久水位推进。这个夹具一直挂载，只证明真失败可重放，不能替代 S-03 的取消订阅输入。 |

### 断言 ⑦—⑧

| 位置 | 旧义及原文冲突 | 新覆盖与夹具 |
|---|---|---|
| ⑦ `1068-selection-wiring:60` | 旧未接视图即 zero notice 与 :689 A 冲突。 | 新精确 [10]、应用 0；回挂后累计应用 3，最终精确三轮与两个画师游标。:59 的零写入只可由本夹具未有可走查游标解释，注释不能推广为离页停止提交。不依赖夹具隐去 out-of-scope GET。 |
| ⑧ `689-document-reorder:104` | 旧视图失败后数量 0 与 :689 B 冲突。 | 新精确 1，重试仍 1，保持 `reordered=true` 和应用次数 2。按断言目的约束的是通知时间与次数，未放宽。 |

八处新断言本身与对应义务相符。① 的相邻旧断言仍锁定了候选的离页不走查行为，阻断合并计 N-01。

### 8 红 → 8 绿独立复跑

从 `D:/tmp/b05m5-r22-20261121/` 读取真实旧断言。红态以 `node --import <base64 data: URL> --test <下列六文件>` 启动；装载器在测试文件上按下列行号表自后往前用旧文件对应行替换，产品模块及夹具保持候选字节。绿态移除 `--import`，同文件列表。路径和行号可直接用 `readFileSync(path,'utf8').split(/\\r?\\n/)` 及 `splice` 复演。

| 测试文件 | 当前行 → 歷史行 |
|---|---|
| `tests/integration/similarity/689-http-sse-contract.test.js` | 219–223 → 219 |
| `tests/unit/waterfall/1041-apply-result.test.js` | 45–46 → 39–40，68 → 62 |
| `tests/unit/waterfall/1041-cursor-prefix.test.js` | 133–134 → 133–134，139–141 → 138–140，147–148 → 146–147 |
| `tests/unit/waterfall/1041-verify-retry.test.js` | 88–89 → 88–89，182 → 182 |
| `tests/unit/web/1068-selection-wiring.test.js` | 60 → 58 |
| `tests/unit/web/689-document-reorder.test.js` | 104 → 103 |

```text
RED tests 23 / pass 15 / fail 8 / RED_EXIT=1
689 零订阅者：零订阅者不得提交完成事实
1041 Promise<false>：刷新失败不得写游标
1041 抛错：Expected values to be strictly deep-equal
1041 单画师缺口：应用失败不得宣称完成
1041 补跑与重放：Expected values to be strictly deep-equal
1041 S-03 视图失败：视图未应用不得通知
1068 会话范围：未接视图时不发完成通知
689 丢响应：未应用成功不得发完成通知
GREEN tests 23 / pass 23 / fail 0 / GREEN_EXIT=0
```

八红均为期望失败，未更改工作树，也未沿用一审第④项的合成旧期望。

## §5 新违规与共灭问答

### 新阻断 N-01 · 离页时普通未读批次停止消费

:689 要求完成事实与视图应用分离，:692 指定离页「不退订、不停 flush」及已核证批次连续前进。运行 §3 的同一会话探针，选中画师 1，已存游标 4，不挂载视图，补取服务有 R5、R6 两轮 completed，只触发两次真实 open，无 SSE 待办。

```text
G02-offpage-first {"trace":[["since",1,4,20],["get",1,5],["notify",1,5]],"notices":[[1,5,5]],"writes":[],"timers":[]}
G02-offpage-again {"trace":[["since",1,4,20],["get",1,5],["notify",1,5]],"notices":[[1,5,5]],"writes":[],"timers":[]}
```

实际少处理 R6，水位仍为 4。首次核证已经完成，未挂载视图这一个条件使当前与下一次 flush 都停止。在相同游标、同一批次、挂载视图且应用成功的对照，两轮均处理，见 §3 O-5。违反最高要求 1。

### 新阻断 N-02 · 多个视图重放槽按事件到达序出队

:689／:692④ 规定同画师按 roundId 升序。运行 `node --import <只读跟踪的 data: URL> --input-type=module -`，用 `node:module.registerHooks` 在 `drainRefresh` 的 view 分支只打印当前队首和列表。游标 0，离页依次送 R2、R1，两个 GET 成功，随后挂载视图并 flush。

```text
before-mount notices=[[1,2,2],[1,1,1]]
view-head 2 queue [ 2, 1 ]
view-head 1 queue [ 1 ]
```

期望回挂的队首顺序是 1、2。对照仅在内存里的入槽点恢复旧 `rows.sort` 行，同输入得到 `view-head 1 queue [ 1, 2 ]`、`view-head 2 queue [ 2 ]`。两态通知均为各一次，差异确在视图重放顺序。违反最高要求 1。

### 新阻断 N-03 · 视图重放仍重复保存已完成事实

最高要求 3、4、5 与 :692④「phase='view' 只重放一次 applied 刷新」。通知前移后，视图重放只读轮号、attempts 和 phase；整份 `fact` 从登记进入列表，之后只作为同一 phase 的真值再次写回，没有事实消费者。`node --import <内存删除变体> --input-type=module -` 让 R1 首次视图失败、主动 flush 再失败、恢复后再 flush。两态各重放两次，总共三次应用、通知与持久写各一次、计时请求 5000 和 10000 ms。

```text
候选 slotKeys attempts,fact,phase,roundId
删除整份 fact 后 slotKeys attempts,phase,roundId
候选与删除变体：GET=[1] notices=[[1,1,1]] writes=[["similarity_cursor_1","1"]]
scope --test 候选 tests 211 / pass 211 / fail 0 / EXIT=0
scope --test 删除变体 tests 211 / pass 211 / fail 0 / EXIT=0
```

装载器只作用在会话模块，给入槽函数直接传已有 `phase`，删掉元素上的 `fact`，对两处 view 调用及 view 的再入槽统一传 `phase:'view'`。这是删除反证。另用 status getter 对 verify 失败后恢复做实测，同一 GET 成功数据读 status 两次，`CHECKED=["status","status"]`；这段既有重复检查仍在本次重构路径，作为同一提交职责的附带结果，不另计。

### 共灭与单向依赖

| 变更函数／模块 | 真实调用者及移除问题后的输出 |
|---|---|
| `flushChains`、`enqueueFlush` | 移走单画师消费串行化，公开 flush 与 retry 唤醒都失去调度。mount、open、实时完成和 selection 经 flush 汇聚，同一 key 只存一条链尾，结算时删除。没有持久的第二游标或全局会话链。 |
| `ensureBaseline` | 唯一读方为 flushForArtist。移走历史基线登记，只失去无水位入口的历史边界建立。本函数只写现有游标键，普通推进仍只经 advanceCursor，不从 pendingRefresh 或到达队列直接写。 |
| `scheduleRetry`／`drainRefresh` | 移走失败重放，定时器、手动 flush 重放与 verify/view 槽共同失效。计时回调进同一 enqueueFlush。每画师一份列表、一张计时器表；暂停条件和槽字段分别见 S-03、N-03。 |
| `consumeRound`／`drainPending` | 移走完成事实交付，通知出口、判重、到达待办处理共同失效。判重集合只有 consumedRounds，批次本地 resolved 集合只表达本次前缀。批次不随已交付实时事件写高水位。离页继续走查不成立，见 N-01。 |
| runner／repository／cluster 新协作 | 移走逐组事实，段内 before/after 观察、成员差异和 group 发布共同失效。两次读数为同一 listClusters，通知走既有 publish。无专门的第二份 live 库。现有物化重写当前 id，见 G-01。 |

源会话导入模型、API 的公开函数；服务器 runner 依赖 repository 方法及 cluster 函数，未读其他域内部字段。新状态均为工厂实例内持有，未引入继承或模块级可变登记。G-05 删除无生产读者 URL 函数，两条读请求的 URL 各一处。

### I1—I4 增量资格

- **I1 改动完备性。** 以下实测为 r13 报告落盘之后的工作树 mtime 命中，独立用 r22 快照与 sha 清单定位字节差异。共 19 个 M5 路径，另有共享候选文件 `src/web/shell/routes.js` 的 B09 hunk。后一项 `git diff --no-index D:/tmp/b05m5-r22-20261121/src/web/shell/routes.js src/web/shell/routes.js` 只增加 `#/misc-search` 分支，归 B09，未并入 M5 缺陷。实际 M5 中还包括一审 I4 表未列的 `similarity-model.test.js` 删除 URL 单测和 `similarity-session.test.js` 的离页用例，均直接对应整改。r13 未留逐路径基线，不能仅凭 r22 差异认证完整的 r13 字节差集。早于 r13 落盘的 r22 差异未当作本轮变更。
- **I2 红→绿。** §4 从实际旧文本独立复现 8 红 8 绿。九条产品整改中的两条未闭，新反例仍红。
- **I3 消费端反证。** `node --import <单点内存变体> --test <测试文件>`。屏蔽 group 发布，`684-live-group-event` 1/5 → 原样 5/5；跳过 ensureBaseline 调用，`684-baseline-entry-points` 1/7 → 7/7；将 notify 移到 applied 后，`689-notify-before-view` 3/5 → 5/5。各红态退出 1、恢复退出 0。真实运行的身份、计时与离页批次限制由 §3／本节另证。
- **I4 变更清单与增量判定。** 候选已按 §2 字节冻结。整改触及本轮可审边界，功能与结构存在阻断，增量不通过。mtime/现字节如下。

| 文件 | 字节 | mtime UTC |
|---|---:|---|
| `src/server/similarity/cluster.js` | 6601 | 2026-11-22T02:03:50.445Z |
| `src/server/similarity/repository.js` | 13529 | 2026-11-22T02:03:56.683Z |
| `src/server/similarity/runner.js` | 7657 | 2026-11-22T02:04:09.127Z |
| `src/web/shell/routes.js` | 2968 | 2026-11-22T03:26:24.294Z |
| `src/web/waterfall/similarity-model.js` | 1298 | 2026-11-22T03:21:18.618Z |
| `src/web/waterfall/similarity-session.js` | 18364 | 2026-11-22T04:19:01.394Z |
| `tests/integration/similarity/689-http-sse-contract.test.js` | 11193 | 2026-11-22T05:00:42.769Z |
| `tests/integration/waterfall/684-baseline-entry-points.test.js` | 6697 | 2026-11-22T02:04:18.888Z |
| `tests/integration/waterfall/684-cold-start-baseline.test.js` | 17028 | 2026-11-22T02:14:15.858Z |
| `tests/unit/similarity/684-live-group-event.test.js` | 5479 | 2026-11-22T02:02:36.040Z |
| `tests/unit/waterfall/1041-apply-result.test.js` | 3399 | 2026-11-22T05:00:42.765Z |
| `tests/unit/waterfall/1041-cursor-prefix.test.js` | 19379 | 2026-11-22T05:00:42.766Z |
| `tests/unit/waterfall/1041-verify-retry.test.js` | 9156 | 2026-11-22T05:00:42.767Z |
| `tests/unit/waterfall/684-retry-slot.test.js` | 2732 | 2026-11-22T02:26:12.393Z |
| `tests/unit/waterfall/689-notify-before-view.test.js` | 7167 | 2026-11-22T04:18:48.224Z |
| `tests/unit/waterfall/689-reorder-fact.test.js` | 3286 | 2026-11-22T03:22:04.565Z |
| `tests/unit/waterfall/similarity-model.test.js` | 1458 | 2026-11-22T03:21:32.784Z |
| `tests/unit/waterfall/similarity-session.test.js` | 5622 | 2026-11-22T03:26:54.828Z |
| `tests/unit/web/1068-selection-wiring.test.js` | 6192 | 2026-11-22T05:00:42.768Z |
| `tests/unit/web/689-document-reorder.test.js` | 5340 | 2026-11-22T05:00:42.768Z |

<details>
<summary>可复制装载器：N-02 队首跟踪与有序对照</summary>

把下段作为 PowerShell 的 `$hook` UTF-8 字符串，执行 `$uri='data:text/javascript;base64,'+[Convert]::ToBase64String([Text.Encoding]::UTF8.GetBytes($hook))`。将 §3 探针中第一个测试循环前的 fixture 定义与本段后一处输入合并，经 stdin 送入 `node --import $uri --input-type=module -`。候选设 `$env:R14_SORT='0'`，排序对照设为 `'1'`。

```js
import {registerHooks} from 'node:module';import {pathToFileURL} from 'node:url';
const target=pathToFileURL('src/web/waterfall/similarity-session.js').href;
registerHooks({load(url,context,next){
 const r=next(url,context);if(url!==target)return r;
 const k="if (item.phase === 'view') {";
 let src=String(r.source);if(src.split(k).length!==2)throw Error('target mismatch');
 if(process.env.R14_SORT==='1'){
  const key='    pendingRefresh.set(artistId, rows);';if(src.split(key).length!==2)throw Error('sort site mismatch');
  src=src.replace(key,'    rows.sort((l,r)=>l.roundId-r.roundId);\n'+key);
 }
 return {...r,source:src.replace(k,k+"\n        console.log('view-head',item.roundId,'queue',pendingRefresh.get(artistId).map(x=>x.roundId));")};
}});
```

```js
const e=fixture({initial:{1:0},rounds:[1,2]});
await e.send(1,2);await e.send(1,1);e.dump('before-mount');
e.addView(()=>true);await e.mount();e.dump('after-mount');e.stop();
```

</details>

<details>
<summary>可复制装载器：N-03 暂存事实删除反证</summary>

同样编码为 data URL。探针比较 `R14_TRACE=1` 下 `R14_ABLATE=0` 与 `1`。用例比较关闭跟踪，运行 `node --import $uri --test <§2 的 79 个 tests 路径>` 与不带装载器的同一组。

```js
import {registerHooks} from 'node:module';
import {pathToFileURL} from 'node:url';
const target=pathToFileURL('src/web/waterfall/similarity-session.js').href;
registerHooks({load(url,ctx,next){
 const out=next(url,ctx);if(url!==target)return out;
 let s=String(out.source);
 const a=s.indexOf('  function queueForRetry(');
 const b=s.indexOf('  // phase ',a);
 if(a<0||b<=a)throw Error('retry source');
 if(process.env.R14_ABLATE==='1'){
  let queue=s.slice(a,b).replace('{ fact = null, attempts = 0 }','{ phase = "verify", attempts = 0 }')
    .replace("phase: fact ? 'view' : 'verify', ...(fact ? { fact } : {})","phase")
    .replace("existing.phase = fact ? 'view' : 'verify';","existing.phase = phase;")
    .replace(/      if \(fact\) existing\.fact = fact;\r?\n      else delete existing\.fact;\r?\n/,'');
  if(/\bfact\b/.test(queue))throw Error('retained object');
  s=s.slice(0,a)+queue+s.slice(b);
  s=s.replace('{ fact: item.fact, attempts: item.attempts }', '{ phase: "view", attempts: item.attempts }');
  s=s.replaceAll('{ fact: completed, attempts }', '{ phase: "view", attempts }');
 }
 if(process.env.R14_TRACE==='1'){
  const head="if (item.phase === 'view') {";
  s=s.replace(head,head+"\n        console.log('slotKeys',Object.keys(item).sort().join(','));");
 }
 return {...out,source:s};
}});
```

```js
let ok=false;
const e=fixture({initial:{1:0},rounds:[1],view:()=>ok});
await e.send(1,1);await e.mount();ok=true;await e.mount();e.dump('applied');e.stop();
```

</details>

## §6 gate

第二次候选清单一致后从仓根执行 `node --test`。本轮没有全量 gate 失败需要归到 B09。末六行与退出码：

```text
ℹ tests 1321
ℹ pass 1320
ℹ fail 0
ℹ cancelled 0
ℹ skipped 1
ℹ todo 0
EXIT=0
```

依据 `.git/hooks/pre-commit` 的十一种扩展名，对 `Get-ChildItem src,tests -Recurse -File` 的实际 Length 检查：`CODE_COUNT=0`。超 20000 B 的两份 JSON 数据为 `src/server/pinyin-table.json=266981` B 和 `src/server/tag-cn.json=388749` B，不在钩子扩展名内。

| 命令 | 末行 | 退出 |
|---|---|---:|
| `node tools/verify-batch-plan.mjs` | PASS V1–V7 | 0 |
| `node tools/verify-schedule.mjs` | PASS SCHEDULE（55 项 / 1120 条 / 后发 19） | 0 |
| `node tools/verify-batch-table.mjs B05` | PASS BATCH-TABLE B05 | 0 |
| `node tools/verify-readers.mjs` | PASS ZERO-READER keys=1200 | 0 |

`src/web/waterfall/similarity-session.js` 为 18,364 B／356 行。

终判前第三次核对，146 个路径、哈希、长度、mtime 均与 §2 冻结相同。候选 SHA-256 `6dfc51ed4fe4c441b69b8ba8b2736f18bbe59e084092f56c0519bf7e9fa9d60a`。

## §7 观察项（不阻断）

- 一审第④项把旧首轮通知断言替成 `[1,2]`。历史快照同位置实际为 `notified=[]`，本轮用旧文本重跑后仍 8 红，差异已在 §4 展开。
- 旧请求数可用于诊断性能。:692 没有把请求次数设为 O-5 阻断，本席用轮次交付及前缀水位判断。
- r13 终局缺失的浏览器专属证据仍照原记录。本派单为增量，实跑 gate 与边界均见 §2、§6。
