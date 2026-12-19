import { describe, expect, it } from 'vitest';
import { formatCents, formatQuantity, lineCents, parsePrice, parseQuantity } from '../src/lib/money';
import {
  applyReturn,
  cartItems,
  commitDraft,
  createSession,
  createStore,
  defaultLang,
  deleteSession,
  editItem,
  emptyDoc,
  filterStores,
  localDate,
  returnEstimate,
  returnedItems,
  setReturned,
  totals,
} from '../src/lib/model';
import { formatDate, translate } from '../src/lib/i18n';

const t0 = new Date(2026, 11, 19, 10, 0, 0);
const at = (min: number) => new Date(t0.getTime() + min * 60_000);

describe('parsePrice', () => {
  it.each([
    ['', null],
    ['   ', null],
    ['3', 300],
    ['3.5', 350],
    ['3,5', 350],
    ['3,50', 350],
    ['0.99', 99],
    ['1,234.50', 123450],
    ['1.234,50', 123450],
    ['1.234', 123400],
    ['1,234', 123400],
    ['1 234,50', 123450],
    ['1,234,567.89', 123456789],
    ['.5', 50],
    ['12.', null],
  ])('%j -> %j', (input, cents) => {
    const r = parsePrice(input);
    if (cents === null && input.trim() !== '') {
      expect(r.ok).toBe(false);
    } else {
      expect(r).toEqual({ ok: true, cents });
    }
  });

  it.each(['abc', '-3', '3.456.7', '1.23.4', '1,2345', '1..5', '3e2', '99999999999'])('rejects %j', (s) => {
    expect(parsePrice(s).ok).toBe(false);
  });
});

describe('quantity', () => {
  it.each([
    ['', 1],
    ['3.5', 3.5],
    ['2', 2],
    ['1.5', 1.5],
    ['1,5', 1.5],
    ['0.125', 0.125],
    [',5', 0.5],
  ])('%j -> %j', (input, q) => expect(parseQuantity(input)).toEqual({ ok: true, quantity: q }));

  it.each(['0', '0.000', '-1', 'abc', '1.2345', '10000', '1,000.5'])('rejects %j', (s) => {
    expect(parseQuantity(s).ok).toBe(false);
  });

  it('multiplies price by quantity and rounds to the cent', () => {
    expect(lineCents(199, 3)).toBe(597);
    expect(lineCents(499, 1.5)).toBe(749); // 748.5 rounds half up
    expect(lineCents(333, 0.1)).toBe(33);
    expect(lineCents(null, 4)).toBe(0);
    // Exact at the limits: 9,999,999.99 x 9998.501 = 99,985,009,900.01499
    expect(lineCents(999_999_999, 9998.501)).toBe(9_998_500_990_001);
  });

  it('formats without trailing zeros', () => {
    expect(formatQuantity(3.5)).toBe('3.5');
    expect(formatQuantity(2)).toBe('2');
    expect(formatQuantity(1234.125)).toBe('1234.125');
  });
});

describe('formatCents', () => {
  it('always uses a dot for decimals', () => {
    expect(formatCents(123450)).toBe('1,234.50');
    expect(formatCents(5)).toBe('0.05');
    expect(formatCents(350)).toBe('3.50');
  });
});

describe('items', () => {
  it('saves nothing when name and price are blank', () => {
    const doc = emptyDoc('en');
    const s = createSession(doc, t0);
    expect(commitDraft(s, '  ', ' ', t0).kind).toBe('empty');
    expect(s.items).toHaveLength(0);
  });

  it('marks an item without price as unconfirmed', () => {
    const s = createSession(emptyDoc('en'), t0);
    const r = commitDraft(s, ' Bread ', '', t0);
    expect(r.kind).toBe('added');
    expect(s.items[0]).toMatchObject({ name: 'Bread', priceCents: null, quantity: 1, unconfirmed: true });
  });

  it('accepts a price without a name', () => {
    const s = createSession(emptyDoc('en'), t0);
    commitDraft(s, '', '2.10', t0);
    expect(s.items[0]).toMatchObject({ name: '', priceCents: 210, unconfirmed: false });
  });

  it('saves a quantity', () => {
    const s = createSession(emptyDoc('en'), t0);
    commitDraft(s, 'Apples', '2.40', t0, '1,5');
    expect(s.items[0]).toMatchObject({ priceCents: 240, quantity: 1.5 });
    expect(commitDraft(s, 'Pears', '1', t0, '0').kind).toBe('invalid');
  });

  it('refuses an invalid price', () => {
    const s = createSession(emptyDoc('en'), t0);
    expect(commitDraft(s, 'Milk', 'abc', t0).kind).toBe('invalid');
    expect(s.items).toHaveLength(0);
  });

  it('orders the cart newest first and returned by return time', () => {
    const s = createSession(emptyDoc('en'), t0);
    commitDraft(s, 'a', '1', at(1));
    commitDraft(s, 'b', '2', at(2));
    commitDraft(s, 'c', '3', at(3));
    expect(cartItems(s).map((i) => i.name)).toEqual(['c', 'b', 'a']);
    setReturned(s.items[0], true, at(5));
    setReturned(s.items[2], true, at(4));
    expect(returnedItems(s).map((i) => i.name)).toEqual(['a', 'c']);
    expect(cartItems(s).map((i) => i.name)).toEqual(['b']);
  });

  it('edits name and price, and restores when both are cleared', () => {
    const s = createSession(emptyDoc('en'), t0);
    commitDraft(s, 'Milk', '1.89', t0);
    const item = s.items[0];
    expect(editItem(item, 'Oat milk', '2,10')).toBe('saved');
    expect(item).toMatchObject({ name: 'Oat milk', priceCents: 210 });
    expect(editItem(item, '', '')).toBe('reverted');
    expect(editItem(item, 'x', 'bad')).toBe('invalid');
    expect(editItem(item, 'Oat milk', '2.10')).toBe('unchanged');
    expect(editItem(item, 'Oat milk', '2.10', '3')).toBe('saved');
    expect(item.quantity).toBe(3);
    expect(editItem(item, 'Oat milk', '2.10', 'x')).toBe('invalid');
    expect(item.quantity).toBe(3);
    expect(item).toMatchObject({ name: 'Oat milk', priceCents: 210, quantity: 3 });
  });

  it('keeps the unconfirmed flag when a price is added later', () => {
    const s = createSession(emptyDoc('en'), t0);
    commitDraft(s, 'Cheese', '', t0);
    editItem(s.items[0], 'Cheese', '4');
    expect(s.items[0].unconfirmed).toBe(true);
  });
});

describe('totals and returns', () => {
  const setup = () => {
    const s = createSession(emptyDoc('en'), t0);
    commitDraft(s, 'a', '1.10', at(1));
    commitDraft(s, 'b', '', at(2));
    commitDraft(s, 'c', '1.50', at(3), '2');
    commitDraft(s, 'd', '4.25', at(4));
    s.items[2].unconfirmed = true;
    return s;
  };

  it('sums the cart and counts unconfirmed items', () => {
    const s = setup();
    expect(totals(s)).toEqual({ cart: 835, returned: 0, unconfirmed: 2, withoutPrice: 1 });
  });

  it('estimates and applies a batch return', () => {
    const s = setup();
    const ids = new Set([s.items[0].id, s.items[3].id]);
    expect(returnEstimate(s, ids)).toEqual({ after: 300, toReturn: 535 });
    expect(applyReturn(s, ids, at(10))).toBe(2);
    expect(totals(s)).toEqual({ cart: 300, returned: 535, unconfirmed: 2, withoutPrice: 1 });
    expect(applyReturn(s, ids, at(11))).toBe(0);
  });
});

describe('sessions and stores', () => {
  it('starts a session dated today with no store', () => {
    const doc = emptyDoc('en');
    const s = createSession(doc, t0);
    expect(s).toMatchObject({ date: '2026-12-19', storeId: null, description: '', items: [] });
    expect(localDate(t0)).toBe('2026-12-19');
  });

  it('resets the last view when its session is deleted', () => {
    const doc = emptyDoc('en');
    const s = createSession(doc, t0);
    doc.settings.lastView = { name: 'session', sessionId: s.id };
    deleteSession(doc, s.id);
    expect(doc.sessions).toHaveLength(0);
    expect(doc.settings.lastView).toEqual({ name: 'home' });
  });

  it('matches stores ignoring case and accents, and does not duplicate', () => {
    const doc = emptyDoc('en');
    const cafe = createStore(doc, '  Café   Central ', t0)!;
    expect(cafe.name).toBe('Café Central');
    expect(createStore(doc, 'cafe central', t0)).toBe(cafe);
    expect(createStore(doc, '   ', t0)).toBeNull();
    createStore(doc, 'Bodega', t0);
    expect(filterStores(doc, 'CAFE').map((s) => s.name)).toEqual(['Café Central']);
    expect(filterStores(doc, '').map((s) => s.name)).toEqual(['Bodega', 'Café Central']);
  });
});

describe('i18n', () => {
  it('picks the language from the browser list', () => {
    expect(defaultLang(['es-VE', 'en'])).toBe('es');
    expect(defaultLang(['fr', 'es'])).toBe('es');
    expect(defaultLang(['de'])).toBe('en');
    expect(defaultLang([])).toBe('en');
  });

  it('fills parameters', () => {
    expect(translate('es', 'unconfirmedCount', { n: 3 })).toBe('3 por confirmar');
  });

  it('formats a calendar date without a timezone shift', () => {
    expect(formatDate('2026-01-01', 'en')).toContain('2026');
    expect(formatDate('2026-01-01', 'en')).toContain('1');
  });
});
