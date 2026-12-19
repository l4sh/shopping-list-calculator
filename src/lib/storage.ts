import { MAX_CENTS, MAX_QUANTITY } from './money';
import { emptyDoc } from './model';
import { DOC_VERSION, type Doc, type Item, type Lang, type Session, type Store, type View } from './types';

export const STORAGE_KEY = 'slc:v1';

/* ---------- validation ---------- */

type Obj = Record<string, unknown>;
const isObj = (v: unknown): v is Obj => typeof v === 'object' && v !== null && !Array.isArray(v);
const isStr = (v: unknown): v is string => typeof v === 'string';
const isIso = (v: unknown): v is string => isStr(v) && !Number.isNaN(Date.parse(v));
const isDate = (v: unknown): v is string => {
  if (!isStr(v) || !/^\d{4}-\d{2}-\d{2}$/.test(v)) return false;
  const [y, m, d] = v.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d;
};
const isId = (v: unknown): v is string => isStr(v) && v.length > 0 && v.length <= 64;
const hasOnly = (o: Obj, keys: string[]) => Object.keys(o).every((k) => keys.includes(k));

function validItem(v: unknown): v is Item {
  return (
    isObj(v) &&
    hasOnly(v, ['id', 'name', 'priceCents', 'quantity', 'unconfirmed', 'createdAt', 'returnedAt']) &&
    isId(v.id) &&
    isStr(v.name) &&
    v.name.length <= 500 &&
    (v.priceCents === null ||
      (Number.isSafeInteger(v.priceCents) && (v.priceCents as number) >= 0 && (v.priceCents as number) <= MAX_CENTS)) &&
    typeof v.quantity === 'number' &&
    v.quantity > 0 &&
    v.quantity <= MAX_QUANTITY &&
    Math.abs(v.quantity * 1000 - Math.round(v.quantity * 1000)) < 1e-6 &&
    typeof v.unconfirmed === 'boolean' &&
    isIso(v.createdAt) &&
    (v.returnedAt === null || isIso(v.returnedAt))
  );
}

function validSession(v: unknown): v is Session {
  return (
    isObj(v) &&
    hasOnly(v, ['id', 'createdAt', 'date', 'storeId', 'description', 'items']) &&
    isId(v.id) &&
    isIso(v.createdAt) &&
    isDate(v.date) &&
    (v.storeId === null || isId(v.storeId)) &&
    isStr(v.description) &&
    v.description.length <= 5000 &&
    Array.isArray(v.items) &&
    v.items.every(validItem)
  );
}

function validStore(v: unknown): v is Store {
  return (
    isObj(v) &&
    hasOnly(v, ['id', 'name', 'createdAt']) &&
    isId(v.id) &&
    isStr(v.name) &&
    v.name.trim().length > 0 &&
    v.name.length <= 200 &&
    isIso(v.createdAt)
  );
}

function validView(v: unknown): v is View {
  if (!isObj(v)) return false;
  if (v.name === 'home') return hasOnly(v, ['name']);
  return v.name === 'session' && hasOnly(v, ['name', 'sessionId']) && isId(v.sessionId);
}

const uniqueIds = (xs: { id: string }[]) => new Set(xs.map((x) => x.id)).size === xs.length;

export type Validation = { ok: true; doc: Doc } | { ok: false; reason: 'newer' | 'invalid' };

/** Check that an unknown value is a complete, well-formed document. */
export function validateDoc(v: unknown): Validation {
  if (!isObj(v)) return { ok: false, reason: 'invalid' };
  if (typeof v.version === 'number' && v.version > DOC_VERSION) return { ok: false, reason: 'newer' };
  const s = v.settings;
  const ok =
    hasOnly(v, ['version', 'settings', 'stores', 'sessions']) &&
    v.version === DOC_VERSION &&
    isObj(s) &&
    hasOnly(s, ['lang', 'lastView']) &&
    (s.lang === 'en' || s.lang === 'es') &&
    validView(s.lastView) &&
    Array.isArray(v.stores) &&
    v.stores.every(validStore) &&
    uniqueIds(v.stores) &&
    Array.isArray(v.sessions) &&
    v.sessions.every(validSession) &&
    uniqueIds(v.sessions) &&
    v.sessions.every((x) => uniqueIds(x.items));
  return ok ? { ok: true, doc: v as unknown as Doc } : { ok: false, reason: 'invalid' };
}

/* ---------- load and save ---------- */

export type LoadError = 'newer' | 'corrupt' | 'locked';
export type LoadResult = { doc: Doc; error: null | LoadError };

/**
 * Read the document. A newer version is reported and must not be overwritten. A broken
 * document is kept under a separate key and the app starts empty.
 */
export function load(storage: Storage, lang: Lang, now: Date): LoadResult {
  let raw: string | null;
  try {
    raw = storage.getItem(STORAGE_KEY);
  } catch {
    return { doc: emptyDoc(lang), error: 'locked' };
  }
  if (raw === null) return { doc: emptyDoc(lang), error: null };
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    parsed = undefined;
  }
  const v = validateDoc(parsed);
  if (v.ok) return { doc: v.doc, error: null };
  if (v.reason === 'newer') return { doc: emptyDoc(lang), error: 'newer' };
  try {
    storage.setItem(`slc:corrupt:${now.toISOString()}`, raw);
  } catch {
    // No room for a copy: leave the original where it is and refuse to write over it.
    return { doc: emptyDoc(lang), error: 'locked' };
  }
  storage.removeItem(STORAGE_KEY);
  return { doc: emptyDoc(lang), error: 'corrupt' };
}

export function save(storage: Storage, doc: Doc): void {
  storage.setItem(STORAGE_KEY, JSON.stringify(doc));
}

/* ---------- export and import ---------- */

export const exportFileName = (date: string): string => `shopping-sessions-${date}.json`;

export const serialize = (doc: Doc): string => JSON.stringify(doc);

/** Largest import accepted, in bytes. Well above what localStorage can hold. */
export const MAX_IMPORT_BYTES = 25_000_000;

export interface ImportPlan {
  incoming: Doc;
  addSessions: number;
  replaceSessions: number;
  addStores: number;
  replaceStores: number;
}

export type ImportCheck = { ok: true; plan: ImportPlan } | { ok: false; reason: 'newer' | 'invalid' };

export function planImport(current: Doc, text: string): ImportCheck {
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    return { ok: false, reason: 'invalid' };
  }
  const v = validateDoc(parsed);
  if (!v.ok) return v;
  const sIds = new Set(current.sessions.map((s) => s.id));
  const stIds = new Set(current.stores.map((s) => s.id));
  const replaceSessions = v.doc.sessions.filter((s) => sIds.has(s.id)).length;
  const replaceStores = v.doc.stores.filter((s) => stIds.has(s.id)).length;
  return {
    ok: true,
    plan: {
      incoming: v.doc,
      addSessions: v.doc.sessions.length - replaceSessions,
      replaceSessions,
      addStores: v.doc.stores.length - replaceStores,
      replaceStores,
    },
  };
}

/** Merge an import: match by id, add what is new, replace what matches. Settings stay. */
export function applyImport(current: Doc, incoming: Doc): void {
  const mergeById = <T extends { id: string }>(mine: T[], theirs: T[]): T[] => {
    const byId = new Map(theirs.map((x) => [x.id, x]));
    const kept = mine.map((x) => byId.get(x.id) ?? x);
    const mineIds = new Set(mine.map((x) => x.id));
    return [...kept, ...theirs.filter((x) => !mineIds.has(x.id))];
  };
  current.stores = mergeById(current.stores, incoming.stores);
  current.sessions = mergeById(current.sessions, incoming.sessions);
}
