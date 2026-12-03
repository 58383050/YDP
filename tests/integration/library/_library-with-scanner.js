import { createLibraryServices } from '../../../src/server/library/routes.js';
import { createScanner } from '../../../src/server/library/scanner.js';
import { createVersions } from '../../../src/server/platform/works/versions.js';

// Scanner tests and fixture seeding need scan results before presence verification runs.
export function createLibraryWithScanner(options) {
  const library = createLibraryServices(options);
  const { db, fsOps, identityRepo } = options;
  const { repo, pathConfig, removal } = library;
  return {
    ...library,
    scanner: createScanner({
      repo, pathConfig, removal, fsOps, identityRepo,
      attributeVersion: createVersions(db).versionIdOfContent,
    }),
  };
}
