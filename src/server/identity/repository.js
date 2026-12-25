import { createFirstFullState } from './first-full.js';
import { createImportSelection } from './import-selection.js';
// 身份域仓储入口。画师、名称、账号、候选与勾选在此写入，事件读写由 identity-events 装配。
import { createStatements } from '../db/statements.js';
import { withTransaction } from '../db.js';
import { createPriorityResolver } from '../platform/priority.js';
import { firstPartyOrigin } from '../platform/firstparty.js';
import { createSourceNames } from './source-names.js';
import { createCandidateReads, REVIEW_READY } from './candidate-reads.js';
import { createProfileCache, createProfilePages, createProfileExternalLinks } from './profile-cache.js';
import { createFetchScopeRepository } from './fetch-scope.js';
import { createIdentityEvents } from './identity-events.js';

// §7：账号行的唯一列清单与唯一映射；四条读路径只差 WHERE/ORDER BY。
const ACCOUNT_FIELDS = `id, artist_id, platform, account_uid, display_name, status, binding_origin,
           first_full_done, binding_evidence AS bindingEvidence`;
// R08/R11a：有效账号集的唯一判定常量，countEffectiveAccounts 与 listConflictRows 共用。
const EFFECTIVE_ACCOUNT = "status <> 'archived'";
const IDENTIFICATION_STARTED = 'artist_identification_started';
const SEARCH_IDENTIFICATION = `EXISTS (SELECT 1 FROM identity_event e
  WHERE e.kind = '${IDENTIFICATION_STARTED}' AND e.subject = 'artist:' || a.id)`;

function catalogTagOf(evidence, platform, uid, name) {
  const tag = evidence.find((item) => item?.kind === 'catalog_tag')?.tag;
  if (tag || !name || !/^\d+$/.test(uid) || ['P','D','Y'].includes(platform) || firstPartyOrigin(platform)) return tag;
  return name;
}

function toAccount(row) {
  if (!row) return null;
  const bindingEvidence = JSON.parse(row.bindingEvidence);
  const catalogTag = catalogTagOf(bindingEvidence, row.platform, row.account_uid, row.display_name);
  return { ...row, accountUid: row.account_uid, bindingEvidence, catalogTag };
}

export function createIdentityRepository(db, { onAccountAdded, onFetchScopeAdded } = {}) {
  const { one, all, run } = createStatements(db);
  const priority = createPriorityResolver(db);
  const { getCandidate, listArtistCandidates, managedFolderName, candidateEvidence } = createCandidateReads(db);
  const { recordArtistRemoval, artistRemovalBoundary, ...events } = createIdentityEvents(db);

  function notifyBinding(id, artistId) {
    if (!onAccountAdded) return;
    const row = repository.getAccount(id);
    if (row?.artist_id !== artistId) return;
    const { platform, accountUid, catalogTag, display_name: displayName } = row;
    onAccountAdded({ platform, accountUid, artistId, displayName, ...(catalogTag ? { catalogTag } : {}) });
  }

  const repository = {
    classifiedSources: priority.classifiedSources,
    profiles: createProfileCache(db),
    profilePages: createProfilePages(db),
    profileExternalLinks: createProfileExternalLinks(db),
    ...createFetchScopeRepository(db, onFetchScopeAdded),
    ...events,
    getCandidate,
    listArtistCandidates,
    pendingArtistIds() {
      return new Set(all(`SELECT DISTINCT artist_id FROM binding_candidate WHERE status = 'pending'
        ORDER BY artist_id IN artist_selection DESC, artist_id`)
        .map(row => row.artist_id));
    },
    // R06：复合写入的原子边界，复用 db.js 的唯一 withTransaction 实现。
    transaction(fn) {
      return withTransaction(db, fn);
    },

    // ---- artist（546 重新收录 / 547 待识别 / 554 恢复识别）----
    createArtist({ status = 'pending_identity', selected = false } = {}) {
      const info = run('INSERT INTO artist (status) VALUES (?)', status);
      const id = Number(info.lastInsertRowid);
      if (selected) repository.setSelection(id, true);
      return id;
    },
    getArtist(id) {
      return one('SELECT id, status FROM artist WHERE id = ?', id) ?? null;
    },
    getArtistLifetime(id) {
      return repository.getArtist(id) ? artistRemovalBoundary(id) : null;
    },
    listArtists() {
      return all('SELECT id, status FROM artist ORDER BY id');
    },
    setArtistStatus(id, status) {
      run('UPDATE artist SET status = ? WHERE id = ?', status, id);
    },
    countAccounts(artistId) {
      return one('SELECT COUNT(*) AS n FROM account WHERE artist_id = ?', artistId).n;
    },
    // R08：有效账号数（裁定六/七的重算依据）；判定条件只引用 EFFECTIVE_ACCOUNT。
    countEffectiveAccounts(artistId) {
      return one(
        `SELECT COUNT(*) AS n FROM account WHERE artist_id = ? AND ${EFFECTIVE_ACCOUNT}`,
        artistId,
      ).n;
    },

    // ---- artist_name（541/562 命名与别名 / 563 改名 / 564 悬停 / 72 证伪）----
    listNames(artistId) {
      return all(
        'SELECT id, artist_id, name, kind, source, is_falsified FROM artist_name WHERE artist_id = ? ORDER BY id',
        artistId,
      );
    },
    currentName(artistId) {
      const row = one("SELECT name FROM artist_name WHERE artist_id = ? AND kind = 'current'", artistId);
      return row ? row.name : null;
    },
    getName(id) {
      return (
        one('SELECT id, artist_id, name, kind, source, is_falsified FROM artist_name WHERE id = ?', id) ?? null
      );
    },
    addName({ artistId, name, kind = 'alias', source = 'manual' }) {
      const info = run(
        'INSERT INTO artist_name (artist_id, name, kind, source) VALUES (?, ?, ?, ?)',
        artistId,
        name,
        kind,
        source,
      );
      return Number(info.lastInsertRowid);
    },
    // R2C-02：命中既有行即原样返回 id，绝不 UPDATE（不改 kind / source / is_falsified）；
    // 未命中才以 alias 新行落库，source 仅此一次写入（[选择] U1 不可变出处）。
    ensureName(artistId, name, source) {
      const existing = one('SELECT id FROM artist_name WHERE artist_id = ? AND name = ?', artistId, name);
      if (existing) return existing.id;
      return repository.addName({ artistId, name, source });
    },
    managedFolderName,
    ...createSourceNames({ one, all, run, nameSourceOrder: () => repository.nameSourceOrder(),
      ensureName: (...args) => repository.ensureName(...args), getName: id => repository.getName(id),
    }),
    // 515/541：标准名取名所依的名称来源序。
    nameSourceOrder() {
      return priority.orderFor('name');
    },
    setCurrentName(artistId, name, source) {
      const current = one("SELECT id, name FROM artist_name WHERE artist_id = ? AND kind = 'current'", artistId);
      if (current && current.name === name) return current.id;
      const id = repository.ensureName(artistId, name, source);
      if (current) run("UPDATE artist_name SET kind = 'former' WHERE id = ?", current.id);
      run("UPDATE artist_name SET kind = 'current', is_falsified = 0 WHERE id = ?", id);
      return id;
    },
    setAliasFalsified(id, falsified) {
      run('UPDATE artist_name SET is_falsified = ? WHERE id = ?', falsified ? 1 : 0, id);
    },
    // R17 / §8：名称检索唯一 SQL，只查 artist_name（全 kind、排除已证伪），不含账号字段。
    searchArtists(term) {
      const like = `%${term.replace(/[\\%_]/g, (c) => `\\${c}`)}%`;
      return all(
        `SELECT DISTINCT a.id, a.status
           FROM artist a
           JOIN artist_name n ON n.artist_id = a.id AND n.is_falsified = 0
          WHERE n.name LIKE ? ESCAPE '\\'
          ORDER BY a.id`,
        like,
      );
    },

    // ---- account（537/538 绑定权限 / 542 解绑 / 551 多账号 / 556 账号 ID 判定 / 557—559 归档）----
    // 58/539：证据数组的编解码只在仓储发生，四条读路径返回同一形状（§7）。
    addAccount({ artistId, platform, accountUid, displayName = '', origin = 'manual', evidence = [] }) {
      if (firstPartyOrigin(platform)) priority.registerNewSource(platform);
      const info = run(
        `INSERT INTO account (artist_id, platform, account_uid, display_name, binding_origin, binding_evidence)
         VALUES (?, ?, ?, ?, ?, ?)`,
        artistId,
        platform,
        accountUid,
        displayName,
        origin,
        JSON.stringify(evidence),
      );
      // 绑定写入事实外泄位（二审 r4 D4：594 补捞触发＝identity 域真实绑定写入，不是登录 onBound）。
      // 组合根注入；绑定语义唯一实现点 identity/binding.js 的 writeBinding 是本函数唯一调用方，
      // 故触发面＝绑定写入面，无第二事实表示。回调只读事实、不得同步写库（事务内只调度异步作业）。
      notifyBinding(Number(info.lastInsertRowid), artistId);
      return Number(info.lastInsertRowid);
    },
    getAccount(id) {
      return toAccount(one(`SELECT ${ACCOUNT_FIELDS} FROM account WHERE id = ?`, id));
    },
    listAccounts(artistId) {
      return all(`SELECT ${ACCOUNT_FIELDS} FROM account WHERE artist_id = ? ORDER BY id`, artistId).map(toAccount);
    },
    listAllAccounts(status) {
      const where = status ? ' WHERE status = ?' : '';
      return all(`SELECT ${ACCOUNT_FIELDS} FROM account${where} ORDER BY id`, ...(status ? [status] : [])).map(toAccount);
    },
    listAccountsByPlatformUid(platform, accountUid) {
      return all(
        `SELECT ${ACCOUNT_FIELDS} FROM account WHERE platform = ? AND account_uid = ? ORDER BY id`,
        platform,
        accountUid,
      ).map(toAccount);
    },
    // R11a / B1：冲突判定的唯一实现。有效集与阈值只在此一处；按 (platform, account_uid)
    // 返回已分好组的 members 形状，conflicts.js 只组装、不重算键或分组边界。
    listConflictRows({ platform, accountUid } = {}) {
      const byKey = platform !== undefined && accountUid !== undefined;
      const keyWhere = byKey ? 'WHERE platform = ? AND account_uid = ?' : '';
      const rows = all(
        `WITH effective AS (
           SELECT ${ACCOUNT_FIELDS} FROM account WHERE ${EFFECTIVE_ACCOUNT}
         ), dup AS (
           SELECT platform, account_uid FROM effective
           GROUP BY platform, account_uid
           HAVING COUNT(DISTINCT artist_id) > 1
         )
         SELECT effective.* FROM effective
         JOIN dup USING (platform, account_uid)
         ${keyWhere}
         ORDER BY platform, account_uid, artist_id`,
        ...(byKey ? [platform, accountUid] : []),
      ).map(toAccount);
      const groups = [];
      for (const row of rows) {
        const last = groups[groups.length - 1];
        if (last && last.platform === row.platform && last.accountUid === row.account_uid) {
          last.members.push(row);
        } else {
          groups.push({ platform: row.platform, accountUid: row.account_uid, members: [row] });
        }
      }
      return groups;
    },
    updateAccount(id, { displayName, status }) {
      if (displayName !== undefined) run('UPDATE account SET display_name = ? WHERE id = ?', displayName, id);
      if (status !== undefined) run('UPDATE account SET status = ? WHERE id = ?', status, id);
    },
    // 537 人工绑定优先：人工确认把已存在的自动绑定改判到人工指定的画师。
    reassignAccount(id, artistId, origin, evidence) {
      run(`UPDATE account SET artist_id = ?, binding_origin = ?, binding_evidence = COALESCE(?, binding_evidence)
        WHERE id = ?`, artistId, origin, evidence ? JSON.stringify(evidence) : null, id);
      if (evidence) queueMicrotask(() => notifyBinding(id, artistId));
    },
    deleteAccount(id) {
      run('DELETE FROM account WHERE id = ?', id);
    },

    ...createFirstFullState(db),
    ...createImportSelection(db),

    // ---- artist_selection（543 勾选集合与抓取集合独立 / 12 单选与多选）----
    setSelection(artistId, selected) {
      if (selected) run('INSERT OR IGNORE INTO artist_selection (artist_id) VALUES (?)', artistId);
      else run('DELETE FROM artist_selection WHERE artist_id = ?', artistId);
    },
    isSelected(artistId) {
      return Boolean(one('SELECT 1 AS x FROM artist_selection WHERE artist_id = ?', artistId));
    },
    listSelection() {
      return all('SELECT artist_id FROM artist_selection ORDER BY artist_id').map((r) => r.artist_id);
    },

    // §3.3 跨域调用点：library/scanner.js 建档时调用；身份表仍由本文件写。
    // 571：新文件夹收录 → 待识别（不抓取）、初始勾选；546：重新添加生成新画师记录。
    ensureArtistFromFolder(folderName) {
      return repository.transaction(() => {
        const artistId = repository.createArtist();
        repository.applyImportSelection(artistId);
        repository.setCurrentName(artistId, folderName, 'manual');
        return artistId;
      });
    },

    // 570：清除管理项与关联状态，不凭旧记录复活；546：旧 id 的别名与账号不被复活。
    clearForArtist(artistId) {
      run('DELETE FROM identity_event WHERE kind = ? AND subject = ?', IDENTIFICATION_STARTED, `artist:${artistId}`);
      run('DELETE FROM artist_selection WHERE artist_id = ?', artistId);
      repository.removeFetchScope(artistId);
      run('DELETE FROM identity_event WHERE kind = ? AND detail = ?', REVIEW_READY, String(artistId));
      run('DELETE FROM binding_candidate WHERE artist_id = ?', artistId);
      run('DELETE FROM account WHERE artist_id = ?', artistId);
      run('DELETE FROM artist_name WHERE artist_id = ?', artistId);
      run('DELETE FROM artist WHERE id = ?', artistId);
      recordArtistRemoval(artistId);
    },

    // ---- binding_candidate（548 弱证据队列 / 549 否认分支 / 540 不重复处理）----
    startIdentification() {
      const id = repository.createArtist();
      repository.addEvent(IDENTIFICATION_STARTED, `artist:${id}`);
      return id;
    },
    finishIdentification(artistId) {
      return run(`UPDATE identity_event SET detail = 'confirmed'
        WHERE kind = ? AND detail = '' AND subject = 'artist:' || (
        SELECT id FROM artist WHERE id = ? AND status = 'pending_identity'
          AND NOT EXISTS (SELECT 1 FROM binding_candidate WHERE artist_id = artist.id AND status = 'confirmed')
      )`, IDENTIFICATION_STARTED, artistId).changes > 0;
    },
    findPendingIdentification(candidates) {
      const keys = JSON.stringify(candidates.map(({ platform, accountUid }) => [platform, accountUid]));
      const row = one(
        `SELECT c.artist_id
           FROM binding_candidate c
           JOIN artist a ON a.id = c.artist_id AND a.status = 'pending_identity'
          WHERE ${SEARCH_IDENTIFICATION}
          GROUP BY c.artist_id
         HAVING count(*) = json_array_length(?)
            AND count(*) = count(CASE WHEN c.status = 'pending' AND EXISTS (
              SELECT 1 FROM json_each(?) k
               WHERE json_extract(k.value, '$[0]') = c.platform AND json_extract(k.value, '$[1]') = c.account_uid
            ) THEN 1 END)
          ORDER BY c.artist_id LIMIT 1`,
        keys, keys,
      );
      return row?.artist_id ?? null;
    },
    addCandidate({ artistId, platform, accountUid, displayName = '', evidence = [] }) {
      const existing = one(
        "SELECT id FROM binding_candidate WHERE artist_id = ? AND platform = ? AND account_uid = ? AND status = 'pending'",
        artistId,
        platform,
        accountUid,
      );
      if (existing) return existing.id;
      const info = run(
        'INSERT INTO binding_candidate (artist_id, platform, account_uid, display_name, evidence) VALUES (?, ?, ?, ?, ?)',
        artistId,
        platform,
        accountUid,
        displayName,
        JSON.stringify(candidateEvidence(artistId, evidence)),
      );
      return Number(info.lastInsertRowid);
    },
    updateCandidate(id, { displayName, evidence }) {
      run(
        'UPDATE binding_candidate SET display_name = ?, evidence = ? WHERE id = ?',
        displayName,
        JSON.stringify(candidateEvidence(getCandidate(id).artist_id, evidence)),
        id,
      );
    },
    setCandidateStatus(id, status) {
      run('UPDATE binding_candidate SET status = ? WHERE id = ?', status, id);
    },

    // ---- society / society_relation / society_account（472/474/476/477；M4 增）----
    // identity 域表唯一写者纪律：三张社团表也只由本文件写（societies.js 只做语义）。
    localArtistsNamed(names) {
      const matches = all(
        `WITH wanted AS (SELECT value FROM json_each(?))
         SELECT name, artist_id FROM artist_name WHERE name IN wanted AND is_falsified = 0
         UNION SELECT rel_path, artist_id FROM artist_folder WHERE rel_path IN wanted`,
        JSON.stringify(names),
      );
      return Map.groupBy(matches, row => row.name);
    },
    createSociety({ name, sourceUrl, evidence, status }) {
      const info = run(
        'INSERT INTO society (name, source_url, status) VALUES (?, ?, ?)',
        name,
        sourceUrl,
        status,
      );
      const id = Number(info.lastInsertRowid);
      return repository.getSociety(id);
    },
    getSociety(id) {
      const row = one('SELECT id, name, source_url AS sourceUrl, status FROM society WHERE id = ?', id);
      return row ?? null;
    },
    listSocieties({ status } = {}) {
      const where = status ? 'WHERE status = ?' : '';
      return all(
        `SELECT id, name, source_url AS sourceUrl, status FROM society ${where} ORDER BY id`,
        ...(status ? [status] : []),
      );
    },
    addSocietyAccount({ societyId, platform, accountUid }) {
      const info = run(
        'INSERT INTO society_account (society_id, platform, account_uid) VALUES (?, ?, ?)',
        societyId,
        platform,
        accountUid,
      );
      return one(
        'SELECT id, society_id AS societyId, platform, account_uid AS accountUid FROM society_account WHERE id = ?',
        Number(info.lastInsertRowid),
      );
    },
    addSocietyRelation({ societyId, artistId, kind, evidence, startedAt }) {
      const info = run(
        `INSERT INTO society_relation (society_id, artist_id, kind, status, started_at, evidence)
         VALUES (?, ?, ?, 'active', ?, ?)`,
        societyId,
        artistId,
        kind,
        startedAt,
        JSON.stringify(evidence),
      );
      return repository.getSocietyRelation(Number(info.lastInsertRowid));
    },
    getSocietyRelation(id) {
      const row = one(
        `SELECT id, society_id AS societyId, artist_id AS artistId, kind, status,
                started_at AS startedAt, ended_at AS endedAt, evidence
           FROM society_relation WHERE id = ?`,
        id,
      );
      return row ? { ...row, evidence: JSON.parse(row.evidence) } : null;
    },
    listSocietyRelations({ societyId, artistId } = {}) {
      const wheres = [];
      const args = [];
      if (societyId !== undefined) { wheres.push('society_id = ?'); args.push(societyId); }
      if (artistId !== undefined) { wheres.push('artist_id = ?'); args.push(artistId); }
      const where = wheres.length ? `WHERE ${wheres.join(' AND ')}` : '';
      return all(
        `SELECT id, society_id AS societyId, artist_id AS artistId, kind, status,
                started_at AS startedAt, ended_at AS endedAt, evidence
           FROM society_relation ${where} ORDER BY id`,
        ...args,
      ).map((row) => ({ ...row, evidence: JSON.parse(row.evidence) }));
    },
    // 476/477：退出＝置 status='ended'（唯一允许的行级变更）；ended_at 已知则同置，未知保持 NULL。
    // evidence 传退出后的完整证据数组（追加与标记语义在 societies.js，本文件只写表）。
    setRelationEnded(id, endedAt, evidence) {
      run(
        "UPDATE society_relation SET status = 'ended', ended_at = ?, evidence = ? WHERE id = ?",
        endedAt,
        JSON.stringify(evidence),
        id,
      );
      return repository.getSocietyRelation(id);
    },
  };

  return repository;
}
