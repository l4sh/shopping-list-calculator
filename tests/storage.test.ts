import { describe, expect, it } from 'vitest';
import { commitDraft, createSession, createStore, emptyDoc } from '../src/lib/model';
import { applyImport, load, planImport, save, serialize, STORAGE_KEY, validateDoc } from '../src/lib/storage';

class MemoryStorage implements Storage {
  private m = new Map<string, string>();
  get length() {
    return this.m.size;
  }
  clear() {
    this.m.clear();
  }
  getItem(k: string) {
    return this.m.get(k) ?? null;
  }
  key(i: number) {
    return [...this.m.keys()][i] ?? null;
  }
  removeItem(k: string) {
    this.m.delete(k);
  }
  setItem(k: string, v: string) {
    this.m.set(k, v);
  }
  keys() {
    return [...this.m.keys()];
  }
}

const now = new Date('2026-12-19T15:00:00Z');

function sample() {
  const doc = emptyDoc('es');
  const store = createStore(doc, 'Mercado', now)!;
  const s = createSession(doc, now);
  s.storeId = store.id;
  commitDraft(s, 'Arroz', '2,50', now);
  commitDraft(s, 'Pan', '', now);
  return doc;
}

describe('load and save', () => {
  it('starts empty when nothing is stored', () => {
    const r = load(new MemoryStorage(), 'en', now);
    expect(r.error).toBeNull();
    expect(r.doc.sessions).toEqual([]);
  });

  it('round-trips a document', () => {
    const st = new MemoryStorage();
    const doc = sample();
    save(st, doc);
    expect(load(st, 'en', now)).toEqual({ doc, error: null });
  });

  it('keeps a broken document aside and starts empty', () => {
    const st = new MemoryStorage();
    st.setItem(STORAGE_KEY, '{not json');
    const r = load(st, 'en', now);
    expect(r.error).toBe('corrupt');
    expect(st.getItem(`slc:corrupt:${now.toISOString()}`)).toBe('{not json');
    expect(st.getItem(STORAGE_KEY)).toBeNull();
  });

  it('refuses to touch a broken document it cannot back up', () => {
    const st = new MemoryStorage();
    st.setItem(STORAGE_KEY, '{broken');
    const full = Object.assign(Object.create(st), {
      setItem: () => {
        throw new DOMException('full', 'QuotaExceededError');
      },
      getItem: (k: string) => st.getItem(k),
      removeItem: (k: string) => st.removeItem(k),
    }) as Storage;
    expect(load(full, 'en', now).error).toBe('locked');
    expect(st.getItem(STORAGE_KEY)).toBe('{broken');
  });

  it('reports a newer document and leaves it in place', () => {
    const st = new MemoryStorage();
    const raw = JSON.stringify({ ...sample(), version: 2 });
    st.setItem(STORAGE_KEY, raw);
    const r = load(st, 'en', now);
    expect(r.error).toBe('newer');
    expect(st.getItem(STORAGE_KEY)).toBe(raw);
  });
});

describe('validateDoc', () => {
  it('accepts a real document', () => {
    expect(validateDoc(JSON.parse(serialize(sample()))).ok).toBe(true);
  });

  it.each([
    ['extra field', (d: any) => (d.extra = 1)],
    ['bad price', (d: any) => (d.sessions[0].items[0].priceCents = -1)],
    ['fractional price', (d: any) => (d.sessions[0].items[0].priceCents = 1.5)],
    ['zero quantity', (d: any) => (d.sessions[0].items[0].quantity = 0)],
    ['too precise quantity', (d: any) => (d.sessions[0].items[0].quantity = 1.0005)],
    ['missing quantity', (d: any) => delete d.sessions[0].items[0].quantity],
    ['bad date', (d: any) => (d.sessions[0].date = '19/12/2026')],
    ['impossible date', (d: any) => (d.sessions[0].date = '2026-02-31')],
    ['price over the limit', (d: any) => (d.sessions[0].items[0].priceCents = 1_000_000_000)],
    ['bad lang', (d: any) => (d.settings.lang = 'fr')],
    ['duplicate session', (d: any) => d.sessions.push(d.sessions[0])],
    ['html in id', (d: any) => (d.sessions[0].id = 'x'.repeat(65))],
    ['missing items', (d: any) => delete d.sessions[0].items],
  ])('rejects %s', (_, mutate) => {
    const d = JSON.parse(serialize(sample()));
    mutate(d);
    expect(validateDoc(d)).toEqual({ ok: false, reason: 'invalid' });
  });
});

describe('import', () => {
  it('merges by id and keeps local settings', () => {
    const mine = sample();
    mine.settings.lang = 'en';
    const theirs = JSON.parse(serialize(mine));
    theirs.settings.lang = 'es';
    theirs.sessions[0].description = 'from backup';
    const extra = createSession(theirs, now);
    commitDraft(extra, 'Leche', '1', now);
    createStore(theirs, 'Farmacia', now);

    const check = planImport(mine, JSON.stringify(theirs));
    expect(check.ok).toBe(true);
    if (!check.ok) return;
    expect(check.plan).toMatchObject({ addSessions: 1, replaceSessions: 1, addStores: 1, replaceStores: 1 });

    applyImport(mine, check.plan.incoming);
    expect(mine.sessions).toHaveLength(2);
    expect(mine.sessions[0].description).toBe('from backup');
    expect(mine.stores.map((s) => s.name)).toEqual(['Mercado', 'Farmacia']);
    expect(mine.settings.lang).toBe('en');
  });

  it('refuses junk and newer files', () => {
    expect(planImport(sample(), 'hello')).toEqual({ ok: false, reason: 'invalid' });
    expect(planImport(sample(), '{"version":9}')).toEqual({ ok: false, reason: 'newer' });
  });
});
