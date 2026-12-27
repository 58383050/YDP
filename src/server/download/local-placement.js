import fs from 'node:fs';
import path from 'node:path';
import { randomUUID } from 'node:crypto';
import { conflict } from '../errors.js';
import { contentKeyOfFile } from '../library/content-key.js';
import { parseImageName, rel, replaceArtistName, rotationSidecarOf, toFolderName } from '../library/naming.js';
import { planSplitPackage } from '../library/package-link.js';
import { applyOperation, undoOperations } from '../library/rename-undo.js';
import { withSplitFolder } from '../library/split-folder.js';
import { pageIndexOf } from '../platform/page-key.js';
import { latestVersionRows } from '../platform/works/versions.js';
import { fileBelongsToCard } from '../waterfall/card-file.js';
import { freeNameOf } from './occupancy.js';
import { isActiveStatus } from './task-status.js';

function existingImages(library, page, pageIndex, artistId, destination) {
  const root = library.pathConfig.root();
  const current = latestVersionRows(page);
  const images = [];
  for (const file of library.repo.listAllFiles()) {
    if (!file.present || !fileBelongsToCard(file, page, pageIndex)) continue;
    const absolute = path.join(root, file.rel_path);
    const entry = fs.lstatSync(absolute, { throwIfNoEntry: false });
    if (!entry || !entry.size) continue;
    const parts = file.rel_path.split('/');
    if (!entry.isFile() || library.repo.getFolder(file.artist_id)?.rel_path !== parts[0]
      || parts.some(part => !part || /[. ]$|[\\:]/.test(part))
      || path.relative(fs.realpathSync(root), fs.realpathSync(absolute)) !== path.normalize(file.rel_path)) {
      throw conflict('invalid_source_path');
    }
    const digest = contentKeyOfFile(absolute);
    if (file.contentKey && file.contentKey !== digest) throw conflict('source_changed');
    const latest = current.some(row => row.id === file.versionId || row.contentKey === digest);
    const inPlace = path.posix.dirname(file.rel_path) === destination;
    const rank = Number(latest) * 4 + Number(inPlace) * 2 + Number(file.artist_id === artistId);
    images.push({ file, absolute, digest, rank, inPlace });
  }
  images.sort((left, right) => right.rank - left.rank);
  return images.filter(image => image.digest === images[0].digest);
}

function targetName(file, artistId, artistName) {
  const base = path.posix.basename(file.rel_path);
  const parsed = parseImageName(base);
  if (file.artist_id === artistId || !parsed?.artist) return base;
  return replaceArtistName(base, { oldNames: [parsed.artist], standardName: artistName }) ?? base;
}

export function createLocalPlacement({ library, versions, repo, publish }) {
  const libraryRepo = library.repo;
  return ({ workId, pageKey, artistId, artistName, tier }) => {
    const page = versions.versionRows(workId).filter(row => row.pageKey === pageKey);
    const folder = libraryRepo.getFolder(artistId)?.rel_path ?? toFolderName(artistName).localName;
    const destination = tier ? rel(folder, String(tier)) : folder;
    const images = existingImages(library, page, pageIndexOf(pageKey) ?? 0, artistId, destination);
    if (!images.length) return;
    const [primary, ...duplicates] = images;
    if (primary.inPlace && !duplicates.length) return primary.file.rel_path;
    const active = repo.listTasks().filter(task => isActiveStatus(task.status));
    if (active.some(task => images.some(image => image.file.rel_path === task.target_rel_path))) {
      throw conflict('source_changed');
    }
    const root = library.pathConfig.root();
    const target = primary.inPlace ? primary.file.rel_path : freeNameOf({
      root, repo, libraryRepo, relPath: rel(destination, targetName(primary.file, artistId, artistName)),
    });
    const absolute = path.join(root, target);
    const operations = [];
    const discarded = [];
    const apply = operation => applyOperation(fs, operations, operation);
    function discard(from) {
      const to = from + '.' + randomUUID() + '.tmp';
      apply({ kind: 'move', from, to });
      discarded.push(to);
    }
    function moveLinked(from, to) {
      if (!fs.lstatSync(from).isFile()) throw conflict('source_changed');
      if (!fs.existsSync(to)) apply({ kind: 'move', from, to });
      else if (fs.lstatSync(to).isFile() && fs.readFileSync(from).equals(fs.readFileSync(to))) discard(from);
      else throw conflict('target_conflict');
    }
    function movePackages() {
      const packageRoot = library.pathConfig.packageRoot();
      const staged = primary.inPlace
        ? planSplitPackage(fs, packageRoot, target, rel(destination, randomUUID() + '.tmp')) : [];
      for (const operation of staged) apply(operation);
      const plans = images.filter(image => image.file.rel_path !== target)
        .map(image => planSplitPackage(fs, packageRoot, image.file.rel_path, target));
      for (const operation of plans.flat()) {
        if (operation.kind === 'move') moveLinked(operation.from, operation.to);
        else apply(operation);
      }
      for (const operation of staged) {
        if (operation.kind === 'move') moveLinked(operation.to, operation.from);
      }
    }
    function moveImages(assign) {
      assign(artistId, artistName, []);
      const parent = path.dirname(absolute);
      const directory = fs.lstatSync(parent, { throwIfNoEntry: false });
      if (directory && !directory.isDirectory()) throw conflict('target_conflict');
      if (!directory) apply({ kind: 'mkdir', to: parent });
      movePackages();
      for (const image of images) {
        const { file } = image;
        if (file.rel_path === target) continue;
        const sidecar = rotationSidecarOf(image.absolute);
        if (fs.existsSync(sidecar)) moveLinked(sidecar, rotationSidecarOf(absolute));
        if (image !== primary) {
          discard(image.absolute);
          libraryRepo.setFilePresent(file.id, false);
          continue;
        }
        apply({ kind: 'move', from: image.absolute, to: absolute });
        const previous = libraryRepo.getFile(artistId, target);
        if (previous) {
          libraryRepo.setFilePresent(file.id, false);
          libraryRepo.upsertFile({ ...file, artistId, relPath: target, contentKey: image.digest });
        } else libraryRepo.transferFile(file.id, artistId, target);
      }
    }
    withSplitFolder(library, assign => {
      try {
        libraryRepo.transaction(() => moveImages(assign));
      } catch (error) {
        undoOperations(fs, operations);
        throw error;
      }
    });
    for (const temporary of discarded) fs.unlinkSync(temporary);
    publish({ kind: 'task' });
    return target;
  };
}
