// B05 M5 DPY 域组合装配（§2.1 F-13 单向构造）：018 持久面 ＋ 确认后的编排。
// 逐账号历史事实由 accountBoundaryOf 供货；未就位时编拍照常构造（端点据 state 返回类型化 503），
// 不写伪事实、不留半截行。相似域的装配不在此文件（归 wiring/similarity.js）。

import { createDpyRepository } from '../dpy/repository.js';
import { createDpyComputation } from '../dpy/computation.js';

export function createDpyFoundation({ db, identityRepo, pagesOf, postedAtOf, accountBoundaryOf = null, clock }) {
  const repository = createDpyRepository(db, { clock });
  const computation = createDpyComputation({ repository, identityRepo, pagesOf, postedAtOf, accountBoundaryOf });
  return { repository, computation };
}
