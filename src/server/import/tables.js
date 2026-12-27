import { findArtist, preserveCurrentName } from './identities.js';
import { findWork, preventHistoricalVersionPromotion } from './works.js';
import { mergeLocalFile, normalizeImportedPath } from './files.js';
import { remapReviewJson } from './review.js';
import { normalizeImportedPair } from './similarity.js';
import { mapCrawlBatch } from './crawl.js';
import { advanceImportedBoundary } from './dpy.js';
import { matchFileBackedVersions } from './version-match.js';
import { matchDetachedSimilarityRounds } from './similarity-round-match.js';
import { advanceImportedSnooze } from './snooze.js';
import { advanceImportedNewSiteAck } from './new-site-ack.js';

const artist = { artist_id: 'artist' };
const work = { work_id: 'work' };
const round = { round_id: 'crawl_round' };
const simRound = { round_id: 'similarity_round' };
const computation = { computation_id: 'dpy_computation' };
const item = { item_id: 'review_item' };
const accountKey = ['artist_id', 'platform', 'account_uid'];

// Order is the dependency order of imported records. Each reference uses the destination ID.
export const importTables = Object.freeze({
  artist: { locate: findArtist, insertRow: row => ({ ...row, source_names: '{}' }) },
  artist_name: { refs: artist, key: ['artist_id', 'name'], prepare: preserveCurrentName },
  account: { refs: artist, key: accountKey },
  binding_candidate: { refs: artist, key: accountKey },
  artist_selection: { refs: artist, key: ['artist_id'] },
  artist_fetch_scope: { refs: artist, key: ['artist_id'] },
  society: { key: ['name', 'source_url'] },
  society_account: { refs: { society_id: 'society' }, key: ['society_id', 'platform', 'account_uid'] },
  society_relation: {
    refs: { ...artist, society_id: 'society' },
    key: ['society_id', 'artist_id', 'kind', 'started_at'],
  },
  identity_event: { key: ['kind', 'subject', 'detail', 'at'] },
  work: { locate: findWork },
  work_source: { refs: work, key: ['source', 'source_pid'] },
  work_version: {
    refs: work,
    key: ['work_id', 'source', 'source_pid', 'page_key', 'resolution', 'content_key'],
    matchWhen: row => row.content_key != null || row.resolution != null,
    matchRows: matchFileBackedVersions,
    prepare: preventHistoricalVersionPromotion,
  },
  work_meta: { refs: work, key: ['work_id'] },
  work_attribution: { refs: { main_artist_id: 'artist', archive_society_id: 'society' }, key: ['pid'] },
  work_participant: { refs: artist, key: ['pid', 'artist_id'] },
  review_item: { key: ['kind', 'subject_key'], transform: remapReviewJson(['evidence']) },
  review_decision: {
    refs: { ...item, supersedes: 'review_decision' },
    key: ['item_id', 'verdict', 'payload', 'at'],
    transform: remapReviewJson(['payload', 'before']),
  },
  ai_proposal: { refs: item, key: ['item_id', 'task_text', 'at'], transform: remapReviewJson(['proposal', 'evidence']) },
  crawl_round: {
    key: ['batch_id', 'kind', 'status', 'started_at', 'ended_at'],
    transform: mapCrawlBatch,
  },
  crawl_work: { refs: { ...round, ...work, ...artist }, key: ['round_id', 'source', 'work_id'] },
  crawl_participation: { refs: { ...artist, batch_id: 'crawl_batch' }, key: ['batch_id', 'artist_id', 'source'] },
  crawl_round_stat: { refs: round, key: ['round_id', 'taken_at'] },
  similarity_round: {
    refs: { ...artist, related_round_id: 'crawl_round' },
    key: ['artist_id', 'related_round_id'],
    matchWhen: row => row.related_round_id != null,
    matchRows: matchDetachedSimilarityRounds,
  },
  similarity_round_page: { refs: { ...simRound, ...work }, key: ['round_id', 'work_id', 'page_key'] },
  similarity_pair: {
    refs: { ...artist, ...simRound, ...work, peer_work_id: 'work' },
    key: ['work_id', 'page_key', 'peer_work_id', 'peer_page_key'],
    transform: normalizeImportedPair,
  },
  similarity_cluster: {
    refs: { ...simRound, ...artist, anchor_work_id: 'work' },
    key: ['round_id', 'anchor_work_id', 'anchor_page_key'],
  },
  similarity_cluster_member: { refs: { ...work, cluster_id: 'similarity_cluster' }, key: ['cluster_id', 'work_id', 'page_key'] },
  dpy_marker: {
    refs: { ...artist, boundary_work_id: 'work' },
    key: ['artist_id', 'platform'],
    merge: advanceImportedBoundary,
  },
  dpy_computation: { key: ['decision_seq', 'created_at'] },
  dpy_target: {
    refs: { ...artist, ...computation, anchor_work_id: 'work', boundary_work_id: 'work' },
    key: ['computation_id', 'artist_id', 'platform'],
  },
  dpy_account_result: { refs: { ...artist, ...computation }, key: ['computation_id', ...accountKey] },
  artist_folder: {
    refs: artist, key: ['artist_id'],
    transform: (db, row) => row.rel_path === '' ? row : normalizeImportedPath(db, row),
  },
  local_file: {
    refs: { ...artist, version_id: 'work_version' }, key: ['artist_id', 'rel_path'],
    transform: normalizeImportedPath, merge: mergeLocalFile,
  },
  library_repair: { key: ['id'] },
  source_reminder_snooze: { refs: artist, key: ['artist_id', 'platform'], merge: advanceImportedSnooze },
  artist_new_site_ack: { refs: artist, key: ['artist_id'], merge: advanceImportedNewSiteAck },
});
