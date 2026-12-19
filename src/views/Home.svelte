<script lang="ts">
  import { app, isReadOnly, navigate, persist, requestPersistence, saveDoc, t } from '../lib/app.svelte';
  import { ask } from '../lib/dialog.svelte';
  import { formatDate } from '../lib/i18n';
  import { formatCents } from '../lib/money';
  import { createSession, localDate, sessionsNewestFirst, storeName, totals } from '../lib/model';
  import { applyImport, exportFileName, MAX_IMPORT_BYTES, planImport, serialize, type ImportPlan } from '../lib/storage';
  import type { Doc } from '../lib/types';
  import type { Lang } from '../lib/types';

  const sessions = $derived(sessionsNewestFirst(app.doc));
  let fileInput: HTMLInputElement | undefined = $state();

  function start() {
    const s = createSession(app.doc, new Date());
    persist();
    requestPersistence();
    navigate({ name: 'session', sessionId: s.id });
  }

  function open(e: MouseEvent, id: string) {
    e.preventDefault();
    navigate({ name: 'session', sessionId: id });
  }

  function setLang(lang: Lang) {
    app.doc.settings.lang = lang;
    persist();
  }

  function exportData() {
    const blob = new Blob([serialize($state.snapshot(app.doc))], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = exportFileName(localDate(new Date()));
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  async function importFile(e: Event) {
    const input = e.currentTarget as HTMLInputElement;
    const file = input.files?.[0];
    input.value = '';
    if (!file) return;
    const alert = (title: string) => ask({ title, confirmLabel: t('ok'), cancelLabel: null });
    if (isReadOnly()) return;
    if (file.size > MAX_IMPORT_BYTES) return alert(t('importInvalid'));
    const text = await file.text();
    const check = planImport(app.doc, text);
    if (!check.ok) return alert(t(check.reason === 'newer' ? 'importNewer' : 'importInvalid'));
    const p = check.plan;
    if (p.addSessions + p.replaceSessions + p.addStores + p.replaceStores === 0) {
      return alert(t('importNothing'));
    }
    const lines = [t('importAdd', { sessions: p.addSessions, stores: p.addStores })];
    if (p.replaceSessions + p.replaceStores > 0) {
      lines.push(t('importReplace', { sessions: p.replaceSessions, stores: p.replaceStores }));
    }
    const ok = await ask({
      title: t('importTitle'),
      body: lines.join(' '),
      confirmLabel: t('importButton'),
      cancelLabel: t('cancel'),
    });
    if (!ok) return;
    // Another tab may have changed the data while the dialog was open: plan again.
    const again = planImport(app.doc, text);
    const same = (a: ImportPlan, b: ImportPlan) =>
      a.addSessions === b.addSessions &&
      a.replaceSessions === b.replaceSessions &&
      a.addStores === b.addStores &&
      a.replaceStores === b.replaceStores;
    if (!again.ok || !same(p, again.plan)) return alert(t('importChanged'));
    // Merge into a copy and show it only once it is saved.
    const next = $state.snapshot(app.doc) as Doc;
    applyImport(next, again.plan.incoming);
    if (!saveDoc(next)) return alert(t('saveFailed'));
    app.doc = next;
    requestPersistence();
  }
</script>

<header class="top">
  <h1>{t('appName')}</h1>
  <div class="lang" role="group" aria-label={t('language')}>
    {#each ['en', 'es'] as const as l (l)}
      <button
        type="button"
        class="lang-btn"
        aria-pressed={app.doc.settings.lang === l}
        lang={l}
        onclick={() => setLang(l)}>{l.toUpperCase()}</button
      >
    {/each}
  </div>
</header>

<main>
  <button type="button" class="btn start" onclick={start}>{t('startShopping')}</button>

  <h2 class="visually-hidden">{t('sessions')}</h2>
  {#if sessions.length === 0}
    <p class="empty muted">{t('noSessions')}</p>
  {:else}
    <ul class="list">
      {#each sessions as s (s.id)}
        <li>
          <a href={`#/s/${s.id}`} onclick={(e) => open(e, s.id)}>
            <span class="line1">
              <span class="store">{storeName(app.doc, s.storeId) ?? t('noStore')}</span>
              <span class="total num">{formatCents(totals(s).cart)}</span>
            </span>
            <span class="line2 muted">
              <span class="date">{formatDate(s.date, app.doc.settings.lang)}</span>
              {#if s.description.trim()}
                <span class="desc">{s.description.trim()}</span>
              {/if}
            </span>
          </a>
        </li>
      {/each}
    </ul>
  {/if}
</main>

<footer>
  <p class="muted">{t('backupNote')}</p>
  <div class="backup">
    <button type="button" class="btn text" onclick={exportData}>{t('exportData')}</button>
    <button type="button" class="btn text" onclick={() => fileInput?.click()}>{t('importData')}</button>
    <input
      bind:this={fileInput}
      type="file"
      accept="application/json,.json"
      class="visually-hidden"
      tabindex="-1"
      aria-hidden="true"
      onchange={importFile}
    />
  </div>
</footer>

<style>
  .top {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 1rem;
    padding: 1rem 0 0.75rem;
  }
  h1 {
    font-size: 1.25rem;
    font-weight: 700;
    letter-spacing: -0.01em;
  }
  .lang {
    display: flex;
    border: 1px solid var(--rule);
    border-radius: var(--radius);
    overflow: hidden;
  }
  .lang-btn {
    min-width: 44px;
    min-height: 36px;
    border: 0;
    background: transparent;
    font-size: 0.875rem;
    font-weight: 600;
    cursor: pointer;
  }
  .lang-btn + .lang-btn {
    border-left: 1px solid var(--rule);
  }
  .lang-btn[aria-pressed='true'] {
    background: var(--ink);
    color: var(--paper);
  }
  .start {
    width: 100%;
    min-height: 56px;
    margin: 0.5rem 0 1.5rem;
    font-size: 1.0625rem;
  }
  .empty {
    padding: 1rem 0;
  }
  .list {
    list-style: none;
    margin: 0;
    padding: 0;
    border-top: 1px solid var(--rule);
  }
  .list li {
    border-bottom: 1px solid var(--rule);
  }
  .list a {
    display: block;
    padding: 0.75rem 0.25rem;
    color: inherit;
    text-decoration: none;
  }
  .list a:hover {
    background: var(--paper-2);
  }
  .line1,
  .line2 {
    display: flex;
    gap: 0.75rem;
    min-width: 0;
  }
  .store {
    flex: 1;
    font-weight: 600;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .total {
    font-weight: 600;
  }
  .line2 {
    font-size: 0.875rem;
  }
  .date {
    flex: none;
  }
  .desc {
    flex: 1;
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .desc::before {
    content: '· ';
  }
  footer {
    margin-top: 2.5rem;
    padding: 1rem 0 2rem;
    border-top: 1px solid var(--rule);
    font-size: 0.875rem;
  }
  .backup {
    display: flex;
    gap: 0.5rem;
    margin-top: 0.5rem;
    margin-left: -0.5rem;
  }
</style>
