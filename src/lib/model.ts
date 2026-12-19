import { lineCents, parsePrice, parseQuantity } from './money';
import { DOC_VERSION, type Doc, type Item, type Lang, type Session, type Store } from './types';

export const newId = (): string => crypto.randomUUID();

/** Local calendar date as YYYY-MM-DD. */
export function localDate(d: Date): string {
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

export function defaultLang(languages: readonly string[]): Lang {
  return languages.find((l) => /^(en|es)\b/i.test(l))?.slice(0, 2).toLowerCase() === 'es'
    ? 'es'
    : 'en';
}

export function emptyDoc(lang: Lang): Doc {
  return { version: DOC_VERSION, settings: { lang, lastView: { name: 'home' } }, stores: [], sessions: [] };
}

/* ---------- sessions ---------- */

export function createSession(doc: Doc, now: Date): Session {
  const s: Session = {
    id: newId(),
    createdAt: now.toISOString(),
    date: localDate(now),
    storeId: null,
    description: '',
    items: [],
  };
  doc.sessions.push(s);
  return s;
}

export function deleteSession(doc: Doc, id: string): void {
  doc.sessions = doc.sessions.filter((s) => s.id !== id);
  if (doc.settings.lastView.name === 'session' && doc.settings.lastView.sessionId === id) {
    doc.settings.lastView = { name: 'home' };
  }
}

export const sessionsNewestFirst = (doc: Doc): Session[] =>
  [...doc.sessions].sort((a, b) => b.createdAt.localeCompare(a.createdAt));

/* ---------- stores ---------- */

/** Case- and accent-insensitive form used for matching store names. */
export const normalize = (s: string): string =>
  s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().trim().replace(/\s+/g, ' ');

export function findStore(doc: Doc, name: string): Store | undefined {
  const n = normalize(name);
  return doc.stores.find((s) => normalize(s.name) === n);
}

export function filterStores(doc: Doc, query: string): Store[] {
  const q = normalize(query);
  return doc.stores
    .filter((s) => normalize(s.name).includes(q))
    .sort((a, b) => a.name.localeCompare(b.name));
}

/** Create a store, or return the existing one with the same normalized name. */
export function createStore(doc: Doc, name: string, now: Date): Store | null {
  const clean = name.trim().replace(/\s+/g, ' ');
  if (!clean) return null;
  const existing = findStore(doc, clean);
  if (existing) return existing;
  const s: Store = { id: newId(), name: clean, createdAt: now.toISOString() };
  doc.stores.push(s);
  return s;
}

export const storeName = (doc: Doc, id: string | null): string | null =>
  (id && doc.stores.find((s) => s.id === id)?.name) || null;

/* ---------- items ---------- */

export type CommitResult = { kind: 'empty' } | { kind: 'invalid' } | { kind: 'added'; item: Item };

/** Turn the draft row into an item. Empty name and price save nothing. */
export function commitDraft(
  session: Session,
  name: string,
  price: string,
  now: Date,
  quantity = '',
): CommitResult {
  const parsed = parsePrice(price);
  const qty = parseQuantity(quantity);
  if (!parsed.ok || !qty.ok) return { kind: 'invalid' };
  const cleanName = name.trim();
  if (cleanName === '' && parsed.cents === null) return { kind: 'empty' };
  const item: Item = {
    id: newId(),
    name: cleanName,
    priceCents: parsed.cents,
    quantity: qty.quantity,
    unconfirmed: parsed.cents === null,
    createdAt: now.toISOString(),
    returnedAt: null,
  };
  session.items.push(item);
  return { kind: 'added', item };
}

export type EditResult = 'saved' | 'unchanged' | 'invalid' | 'reverted';

/** Apply an inline edit. Clearing both fields restores the previous values. */
export function editItem(item: Item, name: string, price: string, quantity?: string): EditResult {
  const parsed = parsePrice(price);
  const qty = quantity === undefined ? { ok: true as const, quantity: item.quantity } : parseQuantity(quantity);
  if (!parsed.ok || !qty.ok) return 'invalid';
  const cleanName = name.trim();
  if (cleanName === '' && parsed.cents === null) return 'reverted';
  if (cleanName === item.name && parsed.cents === item.priceCents && qty.quantity === item.quantity) {
    return 'unchanged';
  }
  item.name = cleanName;
  item.priceCents = parsed.cents;
  item.quantity = qty.quantity;
  return 'saved';
}

export function setReturned(item: Item, returned: boolean, now: Date): void {
  item.returnedAt = returned ? now.toISOString() : null;
}

export function applyReturn(session: Session, ids: ReadonlySet<string>, now: Date): number {
  let n = 0;
  for (const item of session.items) {
    if (ids.has(item.id) && item.returnedAt === null) {
      setReturned(item, true, now);
      n++;
    }
  }
  return n;
}

export function deleteItem(session: Session, id: string): void {
  session.items = session.items.filter((i) => i.id !== id);
}

export const cartItems = (s: Session): Item[] =>
  s.items.filter((i) => i.returnedAt === null).sort((a, b) => b.createdAt.localeCompare(a.createdAt));

export const returnedItems = (s: Session): Item[] =>
  s.items
    .filter((i) => i.returnedAt !== null)
    .sort((a, b) => b.returnedAt!.localeCompare(a.returnedAt!));

export const itemTotal = (i: Item): number => lineCents(i.priceCents, i.quantity);

const sum = (items: Item[]): number => items.reduce((t, i) => t + itemTotal(i), 0);

export interface Totals {
  cart: number;
  returned: number;
  unconfirmed: number;
  withoutPrice: number;
}

export function totals(s: Session): Totals {
  const cart = s.items.filter((i) => i.returnedAt === null);
  return {
    cart: sum(cart),
    returned: sum(s.items.filter((i) => i.returnedAt !== null)),
    unconfirmed: cart.filter((i) => i.unconfirmed).length,
    withoutPrice: cart.filter((i) => i.priceCents === null).length,
  };
}

/** Cart and returned figures if the items in `ids` were returned. */
export function returnEstimate(s: Session, ids: ReadonlySet<string>): { after: number; toReturn: number } {
  const cart = s.items.filter((i) => i.returnedAt === null);
  return {
    after: sum(cart.filter((i) => !ids.has(i.id))),
    toReturn: sum(cart.filter((i) => ids.has(i.id))),
  };
}
