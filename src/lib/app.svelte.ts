import { defaultLang } from './model';
import { translate, type Key } from './i18n';
import { load, save, STORAGE_KEY, validateDoc } from './storage';
import type { Doc, View } from './types';

const initial = load(localStorage, defaultLang(navigator.languages ?? [navigator.language]), new Date());

export const app = $state<{ doc: Doc; loadError: null | 'newer' | 'corrupt'; view: View }>({
  doc: initial.doc,
  loadError: initial.error,
  view: { name: 'home' },
});

/** Translate with the current language. */
export const t = (key: Key, params?: Record<string, string | number>): string =>
  translate(app.doc.settings.lang, key, params);

/** Write the document. Never overwrites data saved by a newer version of the app. */
export function persist(): void {
  if (app.loadError === 'newer') return;
  save(localStorage, $state.snapshot(app.doc) as Doc);
}

let askedForPersistence = false;

/** Ask the browser not to evict our storage. Asked once, when there is data worth keeping. */
export function requestPersistence(): void {
  if (askedForPersistence) return;
  askedForPersistence = true;
  navigator.storage?.persist?.().catch(() => {});
}

// Another tab changed the data: take its copy.
window.addEventListener('storage', (e) => {
  if (e.key !== STORAGE_KEY || e.newValue === null) return;
  try {
    const v = validateDoc(JSON.parse(e.newValue));
    if (v.ok) app.doc = v.doc;
  } catch {
    /* ignore a write we cannot read */
  }
});

/* ---------- navigation ---------- */

function parseHash(hash: string): View | null {
  const m = /^#\/s\/([\w-]{1,64})$/.exec(hash);
  if (m) return { name: 'session', sessionId: m[1] };
  if (hash === '' || hash === '#' || hash === '#/') return { name: 'home' };
  return null;
}

const hashFor = (v: View): string => (v.name === 'session' ? `#/s/${v.sessionId}` : '#/');

function show(v: View): void {
  const id = v.name === 'session' ? v.sessionId : null;
  if (id !== null && !app.doc.sessions.some((s) => s.id === id)) {
    v = { name: 'home' };
    history.replaceState(null, '', hashFor(v));
  }
  app.view = v;
  const last = app.doc.settings.lastView;
  if (JSON.stringify(last) !== JSON.stringify(v)) {
    app.doc.settings.lastView = v;
    persist();
  }
}

/** Open a view. From home to a session pushes a history entry so Back returns home. */
export function navigate(v: View, opts: { replace?: boolean } = {}): void {
  if (opts.replace) history.replaceState(null, '', hashFor(v));
  else history.pushState({ inApp: true }, '', hashFor(v));
  show(v);
}

/** Back to home: pop our own entry when there is one, otherwise replace. */
export function goHome(): void {
  if (history.state?.inApp) history.back();
  else navigate({ name: 'home' }, { replace: true });
}

export function startRouter(): void {
  window.addEventListener('popstate', () => show(parseHash(location.hash) ?? { name: 'home' }));
  const fromHash = location.hash && location.hash !== '#/' ? parseHash(location.hash) : null;
  const v = fromHash ?? app.doc.settings.lastView;
  history.replaceState(null, '', hashFor(v));
  show(v);
}
