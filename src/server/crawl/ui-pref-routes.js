import { createUiPrefs } from './ui-prefs.js';
import { enqueueWrite } from '../db.js';
import {
  WATERFALL_BLACKLIST, WATERFALL_HOTKEYS, isWaterfallPref, mergeBlacklist, mergeHotkeys,
  validatePrefValue, readPrefValue,
} from '../platform/ui-pref-catalog.js';

const MERGES = Object.freeze({ [WATERFALL_HOTKEYS]: mergeHotkeys, [WATERFALL_BLACKLIST]: mergeBlacklist });

function fail(status, message) {
  const err = new Error(message);
  err.status = status;
  throw err;
}

function checkKey(key) {
  if (!isWaterfallPref(key)) fail(404, 'pref_not_found');
}

export function createUiPrefRoutes({ db, prefs = createUiPrefs(db), onPrefUpdated = () => {} }) {
  return [
    {
      method: 'GET',
      path: '/api/ui-prefs/:key',
      handler: ({ params }) => {
        checkKey(params.key);
        return { key: params.key, value: readPrefValue(params.key, prefs.get(params.key)) };
      },
    },
    {
      method: 'PUT',
      path: '/api/ui-prefs/:key',
      handler: async ({ params, body }) => {
        checkKey(params.key);
        const value = validatePrefValue(params.key, body?.value);
        const saved = await enqueueWrite(db, () => prefs.set(params.key, value));
        onPrefUpdated(params.key, saved);
        return { key: params.key, value: readPrefValue(params.key, saved) };
      },
    },
    ...Object.entries(MERGES).map(([key, merge]) => ({
      method: 'PATCH',
      path: `/api/ui-prefs/${key}`,
      handler: async ({ body }) => {
        const saved = await enqueueWrite(db, () => prefs.set(key, merge(prefs.get(key), body?.changes)));
        return { key, value: readPrefValue(key, saved) };
      },
    })),
  ];
}
