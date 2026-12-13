// B05 M4 瀑布流域装配唯一处（方案 §4.1／§5.5；R2-B08 收归）：released／repository／postedAt／
// recovery／orderProjection／view 在本函数内构造一次，瀑布流路由、预览路由与相似域共用同一实例
// （已发布投影、本地文件匹配、来源日期、补回、可见全序、展示来源各只有一份实现——第二处装配即
// 第二套事实）。markers（DPY 边界只读面）与相似读面只经此函数注入；两域共享本函数的同一实例。
// 平台站点事实＝source_adapter.target_domain，以 siteOriginOf 注入（唯一读取面＝适配器注册表
// 既有导出 getState）；origin_url 只作内容回链，不在此读。

import { createCoopProjection } from '../identity/coop-credits.js';
import { siteWorksOfSociety } from '../identity/societies.js';
import { createGates } from '../crawl/gates.js';
import { createPriorityResolver } from '../platform/priority.js';
import { createUiPrefs } from '../crawl/ui-prefs.js';
import { createReleasedFacts } from './released-facts.js';
import { createPageIdentity } from './page-identity.js';
import { createAdmittedPages } from './admitted-pages.js';
import { createWaterfallRepository } from './repository.js';
import { createPageDates } from './page-dates.js';
import { createPostedAt } from './posted-at.js';
import { createRecovery } from './recovery.js';
import { createWaterfallOrder } from './order.js';
import { createWaterfallView } from './view.js';
import { createAttributionFacts, societyWorksForArtist } from '../attribution/ownership.js';

export function createWaterfallDomain({ db, identityRepo, crawlRepo, libraryRepo, adapterRegistry, similarityRead = null, markers = [], rotAngleOf = () => 0, clock = Date.now, attributionRepo = null }) {
  const priority = createPriorityResolver(db);
  const prefs = createUiPrefs(db);
  // 473/479/486：归属只读投影（唯一实现在 attribution/ownership.js）；未注入仓储＝无归属事实，行为同旧。
  const attributionFacts = attributionRepo ? createAttributionFacts({ attributionRepo, identityRepo }) : null;
  const pLinkStateOf = (pid) => attributionFacts?.pLinkStateOf(pid) ?? null;
  const attributionOfCard = (sources) => attributionFacts?.factsOfCard({ sources }) ?? null;
  // 479：两套 ID 空间分开——参与画师范围用 societyWorksForArtist（画师参与的作品），
  // 独立社团范围用 attributionFacts.societyPidsOf（按社团归属查作品），不得互相代入。
  const societyWorksOfArtist = (artistId) => attributionFacts
    ? societyWorksForArtist(attributionRepo, artistId).map((entry) => entry.pid)
    : [];
  const societyPidsOf = (societyId) => attributionFacts?.societyPidsOf(societyId) ?? [];
  const siteOriginOf = (source) => adapterRegistry.getState(source)?.target_domain ?? null;
  // 相似读面只认一种形状：取值 → 读面对象或 null。组合根因构造顺序（本域先于相似域）注入
  // 取值函数；其余注入方（e2e 夹具／集成用例）直接给读面对象，此处归一。
  const similarityOf = typeof similarityRead === 'function' ? similarityRead : () => similarityRead;
  const gates = createGates({ repository: crawlRepo, clock });
  const released = createReleasedFacts({ db, gates, roundIds: () => crawlRepo.listRoundIds(), pLinkStateOf });
  // 页身份（646）与准入页并集（683）各成一模块，且都与「卡片当前本地文件」分属不同问题：
  // 移走本地选档不影响前两者；准入页只消费页身份导出，卡片也只消费同一 versionRowsOf／pageKeysOf。
  const pageIdentity = createPageIdentity({ db });
  const admittedPages = createAdmittedPages({
    released,
    gates,
    crawlRepo,
    priority,
    pageIdentity,
  });
  const cards = createWaterfallRepository({
    db,
    released,
    libraryRepo,
    priority,
    pageIdentity,
    rotAngleOf,
    artistOfAdmittedWork: crawlRepo.artistOfWork,
    attributionOfCard,
    cooperation: () => createCoopProjection(identityRepo),
    societyWorksOfArtist,
    societyPidsOf,
    siteWorksOf: id => siteWorksOfSociety(identityRepo, id),
  });
  // 已准入页发布日期（756/DPY）自成一模块：移走卡片本地选档，本模块照常出料。
  const pageDates = createPageDates({ released, pageIdentity });
  // 组合根装配（组合优先于继承）：卡片模块（repository.js 三输出）与准入页模块（admitted-pages.js
  // 一输出）在此合成一个读面，二者实现与存亡互不牵连；消费者只取所需函数。
  const repository = { ...cards, admittedPagesOf: admittedPages.admittedPagesOf };
  // 日期与补回各自独立出料（不因本地文件选择失效）：问题各归 posted-at／recovery。
  const postedAt = createPostedAt({ released, priority });
  const recovery = createRecovery({ released, crawlRepo });
  const orderProjection = createWaterfallOrder({
    repository,
    prefs,
    priority,
    markers,
    postedAtOfSource: postedAt.postedAtOfSource,
    recoveryOf: recovery.recoveryOf,
  });
  const view = createWaterfallView({
    repository,
    siteOriginOf,
    orderProjection,
    similarityOf,
    selectedArtistIds: () => identityRepo.listSelection(),
    clock,
  });
  return {
    repository,
    pageDates,
    postedAt,
    orderProjection,
    view,
    // 读面唯一出口：取用时才解析（不受两域构造先后影响），未就位时如实为 null，端点据此 503。
    get similarity() {
      return similarityOf();
    },
  };
}
