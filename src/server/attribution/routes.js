// 归属与审核域路由（方案 §4 端点 #1—#9）＋社团端点 #10/#11（§4 全表）。
// 只做解包/校验/调用，不写判定（同 identity/routes.js 型）。
// societies 服务经组合根注入（identity/societies.js，本文件不 import identity——§3.3 外无新跨域 import 边）。
// review-changed 发布在 review/ai 服务内部（成功后发布，与 account-health 同型），路由层不重复发布。
import { badRequest } from '../errors.js';

function requireId(params, name = 'id') {
  const id = Number(params[name]);
  if (!Number.isInteger(id) || id <= 0) throw badRequest('invalid_id');
  return id;
}

export function createAttributionRoutes({ review, ai, societies }) {
  return [
    // #1 493 列表/计数、475 入口、499/184 定位（status/kind/subject 精确过滤，不猜测匹配）。
    {
      method: 'GET',
      path: '/api/review/items',
      handler: ({ query }) =>
        review.listView({
          status: query.get('status') ?? undefined,
          kind: query.get('kind') ?? undefined,
          subject: query.get('subject') ?? undefined,
        }),
    },
    // #2 498 受理（独立审核）、495 冲突闸门前提、SUP-06 去重、475/478 集合边界。
    {
      method: 'POST',
      path: '/api/review/items',
      handler: ({ body }) => review.receiveItem(body ?? {}),
    },
    // #3 492 plan(1) 备注编辑与保存（与结论分离）。
    {
      method: 'PATCH',
      path: '/api/review/items/:id',
      handler: ({ params, body }) => review.editNote(requireId(params), body?.note),
    },
    // #3b 492/493 备注保存的撤销（恢复最近一次保存前值并追加审计；409 not_undoable 真实反馈）。
    {
      method: 'POST',
      path: '/api/review/items/:id/note-undo',
      handler: ({ params }) => review.undoNoteEdit(requireId(params)),
    },
    // #3c 484/542 生效归属读面（账号级继承读时派生；只读不回写，工作台展示作品归属时调用）。
    {
      method: 'GET',
      path: '/api/attribution/works/:pid/ownership',
      handler: ({ params }) => review.ownershipOf(requireId(params, 'pid')),
    },
    // #4 481—489、492、494—498 全部结论动作；确认即存（492）。
    {
      method: 'POST',
      path: '/api/review/items/:id/decision',
      handler: ({ params, body }) =>
        review.applyDecision(requireId(params), {
          verdict: body?.verdict,
          payload: body?.payload ?? {},
          note: body?.note,
        }),
    },
    // #5 492 撤销（恢复 before、审计入链；409 not_undoable 真实反馈）。
    {
      method: 'POST',
      path: '/api/review/decisions/:id/undo',
      handler: ({ params }) => review.undoDecision(requireId(params)),
    },
    // #6 490/491 外部 AI 唯一写入面（本批不联网，C11）。
    {
      method: 'POST',
      path: '/api/ai-proposals',
      handler: ({ body }) => ai.submit(body ?? {}),
    },
    // #7 491 人工闸门：approve 经 §3.2 同一路径执行；reject 回 open。
    {
      method: 'POST',
      path: '/api/ai-proposals/:id/:verdict',
      handler: ({ params }) => ai.decide(requireId(params), params.verdict),
    },
    // #8 493 plan(3) 导出。
    {
      method: 'GET',
      path: '/api/review/records/export',
      handler: () => review.exportRecords(),
    },
    // #9 492 plan(5)/498 plan(2) 导入（文件契约＝#8 导出形状，整文件直接提交；已存在 subject
    // 保留现况，不无声覆盖）。
    {
      method: 'POST',
      path: '/api/review/records/import',
      handler: ({ body }) => review.importRecords(body),
    },
    // #10 472 建档（无证据不编造）。
    {
      method: 'POST',
      path: '/api/societies',
      handler: ({ body }) => societies.createSociety(body ?? {}),
    },
    // #11 476/477 关系生命周期与历史（无第三类，477）。
    {
      method: 'POST',
      path: '/api/societies/:id/relations',
      handler: ({ params, body }) => societies.createRelation(requireId(params), body ?? {}),
    },
  ];
}
