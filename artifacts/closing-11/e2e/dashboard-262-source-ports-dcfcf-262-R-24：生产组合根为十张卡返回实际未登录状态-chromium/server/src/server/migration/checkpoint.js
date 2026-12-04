// 迁移任务与逐文件检查点的唯一持久化处（seq 520）：dataDir/migration/job.json＋checkpoint-<jobId>.jsonl，
// 独立于图库盘。job.json 带整体校验和，并记下已提交的检查点条数与链尾；检查点行带链式校验和。
// 改动、抽行、调序或丢失任何已提交记录都判为不可信。
// 没有换行结尾的末行是中断时的半条记录，丢弃后该文件按复制规则重新核对。
// @state-holder migration-job — 当前任务与已验证文件清单；只经本模块读写。
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

const digest = (text) => crypto.createHash('sha256').update(text).digest('hex');
const untrusted = () => Object.assign(new Error('migration_checkpoint_untrusted'), { status: 409 });

export function createCheckpoint({ dataDir }) {
  const dir = path.join(dataDir, 'migration');
  const jobFile = path.join(dir, 'job.json');
  const logFile = (jobId) => path.join(dir, `checkpoint-${jobId}.jsonl`);
  let job = null;
  let entries = [];
  let chain = '';
  let trusted = true;

  function writeJob() {
    const body = JSON.stringify({ job, journal: { count: entries.length, tail: chain } });
    const tmp = `${jobFile}.tmp`;
    fs.writeFileSync(tmp, JSON.stringify({ body, sum: digest(body) }));
    fs.renameSync(tmp, jobFile);
  }

  // journal＝job.json 记下的已提交凭据。日志可以多出追加后尚未记账的完整行，但不能少。
  function loadEntries(journal) {
    const text = fs.readFileSync(logFile(job.jobId), 'utf8');
    const complete = text.slice(0, text.lastIndexOf('\n') + 1);
    let committedTail = '';
    for (const line of complete.split('\n').filter(Boolean)) {
      const { body, sum } = JSON.parse(line);
      if (sum !== digest(chain + body)) throw untrusted();
      chain = sum;
      entries.push(JSON.parse(body));
      if (entries.length === journal.count) committedTail = chain;
    }
    if (entries.length < journal.count || committedTail !== journal.tail) throw untrusted();
    if (complete !== text) fs.writeFileSync(logFile(job.jobId), complete);
  }

  function load() {
    if (!fs.existsSync(jobFile)) return;
    try {
      const { body, sum } = JSON.parse(fs.readFileSync(jobFile, 'utf8'));
      if (sum !== digest(body)) throw untrusted();
      const saved = JSON.parse(body);
      job = saved.job;
      loadEntries(saved.journal);
    } catch {
      trusted = false;
    }
  }

  load();

  return {
    // job.json 本身不可读时 job 为 null 且 trusted=false：知道有过任务，但内容不可用。
    snapshot: () => ({ job: structuredClone(job), trusted }),
    entries: (root) => entries.filter((entry) => entry.root === root),
    begin(next) {
      fs.mkdirSync(dir, { recursive: true });
      job = structuredClone(next);
      entries = [];
      chain = '';
      trusted = true;
      fs.writeFileSync(logFile(job.jobId), '');
      writeJob();
    },
    // 检查点不可信时只在内存里记终态，不改写磁盘上的原始证据。
    update(patch) {
      Object.assign(job, patch);
      if (trusted) writeJob();
    },
    updateRoot(name, patch) {
      Object.assign(job.roots.find((root) => root.root === name), patch);
      writeJob();
    },
    record(entry) {
      const body = JSON.stringify(entry);
      const sum = digest(chain + body);
      fs.appendFileSync(logFile(job.jobId), `${JSON.stringify({ body, sum })}\n`);
      chain = sum;
      entries.push(entry);
      writeJob();
    },
  };
}
