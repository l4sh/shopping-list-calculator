<script lang="ts">
  import { app, goHome, persist, t } from '../lib/app.svelte';
  import { ask } from '../lib/dialog.svelte';
  import { deleteSession } from '../lib/model';
  import type { Session } from '../lib/types';
  import Sheet from './Sheet.svelte';
  import StoreCombobox from './StoreCombobox.svelte';

  let { open = $bindable(false), session }: { open: boolean; session: Session } = $props();

  function setDate(e: Event) {
    const v = (e.currentTarget as HTMLInputElement).value;
    if (/^\d{4}-\d{2}-\d{2}$/.test(v)) {
      session.date = v;
      persist();
    }
  }

  async function remove() {
    const ok = await ask({
      title: t('confirmDeleteSessionTitle'),
      body: t('confirmDeleteSessionBody', { count: session.items.length }),
      confirmLabel: t('delete'),
      cancelLabel: t('cancel'),
      danger: true,
    });
    if (!ok) return;
    open = false;
    deleteSession(app.doc, session.id);
    persist();
    goHome();
  }
</script>

<Sheet bind:open title={t('sessionSettings')}>
  <div class="group">
    <StoreCombobox {session} />
  </div>
  <div class="group">
    <label class="label" for="session-date">{t('date')}</label>
    <input id="session-date" class="field" type="date" value={session.date} onchange={setDate} required />
  </div>
  <div class="group">
    <label class="label" for="session-desc">
      {t('description')} <span class="muted">({t('optional')})</span>
    </label>
    <textarea
      id="session-desc"
      class="field"
      rows="3"
      maxlength="5000"
      bind:value={session.description}
      oninput={persist}
    ></textarea>
  </div>
  <div class="delete">
    <button type="button" class="btn text danger-text" onclick={remove}>{t('deleteSession')}</button>
  </div>

  {#snippet footer()}
    <button type="button" class="btn" onclick={() => (open = false)}>{t('done')}</button>
  {/snippet}
</Sheet>

<style>
  .group + .group {
    margin-top: 1.25rem;
  }
  textarea {
    resize: vertical;
  }
  .delete {
    margin-top: 1.5rem;
    margin-left: -0.5rem;
  }
</style>
