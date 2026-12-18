// 账号健康域表唯一写者（方案 §3.2 纪律 1/2）：只读写 003 / 006 建立的 account_check、
// account_fault、fault_event、account_action；身份域/图库域表一律不碰。
// 纯函数（probe-plan / probe-verdict / human-actions / faults）产出状态，本文件负责持久化。
import { withTransaction } from '../db.js';
import { sharedIssueId } from './faults.js';

const CHECK_KIND = 'homepage_probe'; // account_check(account_id, kind) 的 kind；每账号一条探活状态

const emptyPlan = () => ({
  stage: 0,
  anchorAt: 0,
  nextDueAt: 0,
  lastVerdict: '',
  normalSince: 0,
  pending: 0,
  version: 0,
  // 153：停用以来总时长的持久事实（与 initialPlan 同一字段）；此处是计划形状的默认值，
  // 使读回的计划恒有该键（旧行无此键时按 0 处理＝早已停用，不回落到 30 天重启）。
  disabledAt: 0,
});

function recordOf(accountId, row) {
  if (!row) return { accountId, state: 'active', version: 0, plan: emptyPlan() };
  return { accountId, state: row.state, version: row.version, plan: { ...emptyPlan(), ...JSON.parse(row.plan) } };
}

export function createAccountHealthRepository(db) {
  const one = (sql, ...args) => db.prepare(sql).get(...args);
  const all = (sql, ...args) => db.prepare(sql).all(...args);
  const run = (sql, ...args) => db.prepare(sql).run(...args);

  const repo = {
    getRecord(accountId) {
      const row = one(
        `SELECT state, version, plan FROM account_check WHERE account_id = ? AND kind = ?`,
        accountId,
        CHECK_KIND,
      );
      return recordOf(accountId, row);
    },
    readRecords() {
      const rows = all('SELECT account_id, state, version, plan FROM account_check WHERE kind = ?', CHECK_KIND);
      const byId = new Map(rows.map(row => [row.account_id, row]));
      return accountId => recordOf(accountId, byId.get(accountId));
    },
    putRecord(record) {
      run(
        `INSERT INTO account_check (account_id, kind, state, version, plan) VALUES (?, ?, ?, ?, ?)
         ON CONFLICT(account_id, kind) DO UPDATE SET
           state = excluded.state, version = excluded.version, plan = excluded.plan`,
        record.accountId,
        CHECK_KIND,
        record.state,
        record.version,
        JSON.stringify(record.plan),
      );
    },
    getFaultState() {
      const faults = all(
        `SELECT id, account_id, kind, state FROM account_fault ORDER BY id`,
      ).map((r) => ({
        id: r.id,
        issue: sharedIssueId({ accountId: r.account_id, kind: r.kind }),
        accountId: r.account_id,
        kind: r.kind,
        state: r.state,
      }));
      const events = all(
        `SELECT id, account_fault_id, event_type, at, voided, detail FROM fault_event ORDER BY id`,
      ).map((r) => ({
        id: r.id,
        faultId: r.account_fault_id,
        eventType: r.event_type,
        at: r.at,
        voided: r.voided,
        detail: r.detail,
      }));
      return { faults, events };
    },

    // 把纯函数产出的 next 状态落到库（prev 是调用前的快照）：追加新主待办、改已解决态、追加事件。
    // 只增不改证据（§4）：事件只追加，不回写历史。
    putFaultState(prev, next) {
      withTransaction(db, () => {
        const prevIssues = new Set(prev.faults.map((f) => f.issue));
        for (const f of next.faults) {
          if (!prevIssues.has(f.issue)) {
            run(
              `INSERT INTO account_fault (account_id, kind, state) VALUES (?, ?, ?)`,
              f.accountId,
              f.kind,
              f.state,
            );
          }
        }
        const prevOpen = new Set(prev.faults.filter((f) => f.state === 'open').map((f) => f.issue));
        for (const f of next.faults) {
          if (f.state === 'resolved' && prevOpen.has(f.issue)) {
            run(
              `UPDATE account_fault SET state = 'resolved'
               WHERE account_id = ? AND kind = ? AND state = 'open'`,
              f.accountId,
              f.kind,
            );
          }
        }
        // 163/166：主待办已解决后再次出现新的可信 404，按同一共享故障 ID 重新进入处理区
        // （G-CAND-170 末段不写永久白名单 / G-CAND-174 复发规则不把新故障永久吞掉）。
        // 复用本函数这一处落账实现，不新建清除/复发旁路；历史 404 与作废审计事件只追加、不删。
        const prevResolved = new Set(prev.faults.filter((f) => f.state === 'resolved').map((f) => f.issue));
        for (const f of next.faults) {
          if (f.state === 'open' && prevResolved.has(f.issue)) {
            run(
              `UPDATE account_fault SET state = 'open'
               WHERE account_id = ? AND kind = ? AND state = 'resolved'`,
              f.accountId,
              f.kind,
            );
          }
        }
        for (const e of next.events.slice(prev.events.length)) {
          const fault = next.faults.find((f) => f.issue === e.issue);
          const row = fault
            ? one(`SELECT id FROM account_fault WHERE account_id = ? AND kind = ? ORDER BY id DESC LIMIT 1`, fault.accountId, fault.kind)
            : null;
          run(
            `INSERT INTO fault_event (account_fault_id, event_type, at, voided, detail)
             VALUES (?, ?, ?, ?, ?)`,
            row ? row.id : 0,
            e.eventType,
            e.at,
            e.voided,
            e.detail,
          );
        }
      });
    },

    // 162/163：一次人工处置的三处写入（账号状态、人工动作、当次故障解决）共用同一持久事务，
    // 复用全仓唯一的 withTransaction 实现（db.js）；嵌套的 putFaultState 走 SAVEPOINT，仍在同一事务内，
    // 任一写入失败则三处全回滚，不留下「状态已改但动作日志或故障清除缺失」的半持久化。
    // 不新建第二套保存路径，也不改 003/006 与既有 putFaultState 落账实现。
    commitHumanAction({ record, action, at, prevFaults, nextFaults }) {
      withTransaction(db, () => {
        repo.putRecord(record);
        repo.addAction({ accountId: record.accountId, action, at });
        if (nextFaults) repo.putFaultState(prevFaults, nextFaults);
      });
    },

    // ---- account_action：人工处置日志（先持久化成功才记，162） ----
    addAction(event) {
      run(
        `INSERT INTO account_action (account_id, action, at) VALUES (?, ?, ?)`,
        event.accountId,
        event.action,
        event.at,
      );
    },
    listActions(accountId) {
      return all(
        `SELECT action, at FROM account_action WHERE account_id = ? ORDER BY id`,
        accountId,
      );
    },

    // 152/166 的「逐次有效 404 不重复建主待办」，供集成断言读取。
    countOpenFaults(accountId, kind) {
      return one(
        `SELECT COUNT(*) AS n FROM account_fault WHERE account_id = ? AND kind = ? AND state = 'open'`,
        accountId,
        kind,
      ).n;
    },
  };
  return repo;
}
