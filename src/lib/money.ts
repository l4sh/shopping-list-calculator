import type { Lang } from './types';

/** Largest accepted price: 9,999,999.99. */
export const MAX_CENTS = 999_999_999;

export type PriceParse = { ok: true; cents: number | null } | { ok: false };

/**
 * Parse a price typed by hand. Accepts `3.5`, `3,50`, `1,234.50`, `1.234,50`, `1234`.
 * The last `.` or `,` followed by one or two digits is the decimal separator; every other
 * separator is a thousands separator. Empty or whitespace gives `cents: null`.
 */
export function parsePrice(input: string): PriceParse {
  const s = input.replace(/\s+/g, '');
  if (s === '') return { ok: true, cents: null };
  if (!/^[0-9.,]+$/.test(s) || !/[0-9]/.test(s)) return { ok: false };

  const last = Math.max(s.lastIndexOf('.'), s.lastIndexOf(','));
  let whole = s;
  let frac = '';
  if (last !== -1) {
    const after = s.slice(last + 1);
    if (/^[0-9]{1,2}$/.test(after)) {
      whole = s.slice(0, last);
      frac = after;
      // The decimal separator cannot also group thousands: `3.456.7` is ambiguous.
      if (whole.includes(s[last])) return { ok: false };
    } else if (!/^[0-9]{3}$/.test(after)) {
      return { ok: false };
    }
  }
  // The whole part is plain digits, or digits grouped in threes by one kind of separator.
  if (whole !== '' && !/^[0-9]+$/.test(whole) && !/^[0-9]{1,3}([.,])[0-9]{3}(\1[0-9]{3})*$/.test(whole)) {
    return { ok: false };
  }
  const digits = whole.replace(/[.,]/g, '');

  const cents = Number(digits || '0') * 100 + Number(frac.padEnd(2, '0') || '0');
  if (!Number.isSafeInteger(cents) || cents > MAX_CENTS) return { ok: false };
  return { ok: true, cents };
}

const formatters = new Map<Lang, Intl.NumberFormat>();

export function formatCents(cents: number, lang: Lang): string {
  let f = formatters.get(lang);
  if (!f) {
    f = new Intl.NumberFormat(lang, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    formatters.set(lang, f);
  }
  return f.format(cents / 100);
}
