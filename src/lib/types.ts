export type Lang = 'en' | 'es';

export type View = { name: 'home' } | { name: 'session'; sessionId: string };

export interface Item {
  id: string;
  name: string;
  /** Unit price in integer cents; null when the item has no price. */
  priceCents: number | null;
  /** How many units: greater than 0, at most three decimals (1.5 for 1.5 kg). */
  quantity: number;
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
