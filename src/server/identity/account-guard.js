// 身份域存在性守卫：唯一实现，供 binding.js 与 names.js 复用，消除二者循环依赖。
import { onlyParticipation } from './candidate-reads.js';
import { notFound } from '../errors.js';

export function requireAccount(repo, accountId) {
  const account = repo.getAccount(accountId);
  if (!account) throw notFound('account_not_found');
  return account;
}

export function requireArtist(repo, artistId) {
  const artist = repo.getArtist(artistId);
  if (!artist) throw notFound('artist_not_found');
  return artist;
}

export function requireName(repo, nameId) {
  const row = repo.getName(nameId);
  if (!row) throw notFound('name_not_found');
  return row;
}

export function requireCandidate(repo, candidateId) {
  const candidate = repo.getCandidate(candidateId);
  if (!candidate || onlyParticipation(candidate.evidence)) throw notFound('candidate_not_found');
  return candidate;
}
