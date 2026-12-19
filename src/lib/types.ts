export type Lang = 'en' | 'es';

export type View = { name: 'home' } | { name: 'session'; sessionId: string };

export interface Item {
  id: string;
  name: string;
  /** Integer cents; null when the item has no price. */
  priceCents: number | null;
  unconfirmed: boolean;
  createdAt: string;
  returnedAt: string | null;
}

export interface Session {
  id: string;
  createdAt: string;
  /** Local calendar date, YYYY-MM-DD. */
  date: string;
  storeId: string | null;
  description: string;
  items: Item[];
}

export interface Store {
  id: string;
  name: string;
  createdAt: string;
}

export interface Settings {
  lang: Lang;
  lastView: View;
}

export const DOC_VERSION = 1;

export interface Doc {
  version: typeof DOC_VERSION;
  settings: Settings;
  stores: Store[];
  sessions: Session[];
}
