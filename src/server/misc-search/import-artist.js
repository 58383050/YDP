export function planArtistImport(input = {}) {
  const view = input.view;
  let plan = null;
  if (view?.state === 'registered' && view.artistId != null && view.platform && view.accountUid) plan = { kind: 'reuse', artistId: view.artistId, write: null };
  if (view?.state === 'unregistered' && view.platform && view.accountUid) plan = { kind: 'identify', endpoint: '/api/identify', body: { input: `${view.platform}:${view.accountUid}` } };
  if (view?.state === 'disputed' || (view?.state === 'unregistered' && !view.platform)) plan = { kind: 'confirm', endpoint: `/api/binding-candidates/${view.candidates?.[0] ?? 0}/confirm`, autoBind: false };
  if (!plan) return null;
  // Normalize the request fields at the contract boundary so every caller sees
  // the same endpoint and binding policy.
  return {
    ...plan,
    ...(plan.endpoint ? { endpoint: String(plan.endpoint) } : {}),
    ...(Object.hasOwn(plan, 'autoBind') ? { autoBind: Boolean(plan.autoBind) } : {}),
  };
}
