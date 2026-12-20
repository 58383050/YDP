import { portWindowSnapshot, reliableWindowBounds, summarizeWindow } from './port-observer-query.js';

export function readPortWindows(repository, boundary) {
  // Older collections are fixed for this run. At most one five-minute slice per covered port is read.
  return new Map([...reliableWindowBounds(repository.portObservationCollections(boundary))].map(([port, bounds]) => {
    if (bounds.checkpoint != null) return [port, bounds.checkpoint];
    const { collectionId: oldCollection, since, firstAt, asOf } = bounds;
    const rows = repository.listPortObservations({ port, collectionId: oldCollection, since, until: asOf, limit: null });
    const window = summarizeWindow(rows, {
      now: asOf, runStart: since, firstAt,
    });
    return [port, portWindowSnapshot(asOf, window)];
  }));
}
