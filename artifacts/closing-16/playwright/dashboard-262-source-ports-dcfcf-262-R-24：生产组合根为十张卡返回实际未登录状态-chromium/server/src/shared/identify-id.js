// Compact prefixes share the structured identify API's field names.
export const IDENTIFY_ID_TYPES = Object.freeze({
  pid: Object.freeze({ source: 'P', kind: 'work' }),
  uid: Object.freeze({ source: 'P', kind: 'account' }),
  yid: Object.freeze({ source: 'Y', kind: 'work' }),
  did: Object.freeze({ source: 'D', kind: 'work' }),
});

export function parseIdentifyId(text) {
  const match = /^([a-z]+)?([0-9]+)$/i.exec(text);
  if (match === null) return null;
  const key = match[1]?.toLowerCase() ?? 'pid';
  if (!Object.hasOwn(IDENTIFY_ID_TYPES, key)) return null;
  return { ...IDENTIFY_ID_TYPES[key], key, id: match[2], bare: match[1] === undefined };
}
