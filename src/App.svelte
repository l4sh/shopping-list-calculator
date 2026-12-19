<script lang="ts">
  import { app, isReadOnly, startRouter, t } from './lib/app.svelte';
  import type { Key } from './lib/i18n';
  import ConfirmHost from './components/ConfirmHost.svelte';
  import Home from './views/Home.svelte';
  import SessionView from './views/SessionView.svelte';

  startRouter();

  let corruptDismissed = $state(false);

  const messages: Record<NonNullable<typeof app.loadError>, Key> = {
    newer: 'loadNewer',
    corrupt: 'loadCorrupt',
    locked: 'loadLocked',
    unavailable: 'storageUnavailable',
  };

  const session = $derived(
    app.view.name === 'session' ? app.doc.sessions.find((s) => s.id === (app.view as { sessionId: string }).sessionId) : undefined,
  );

  $effect(() => {
    document.documentElement.lang = app.doc.settings.lang;
    document.title = t('appName');
  });
</script>

<div class="page">
  {#if app.loadError && !(app.loadError === 'corrupt' && corruptDismissed)}
    <div class="banner" role="alert">
      <p>{t(messages[app.loadError])}</p>
      {#if app.loadError === 'corrupt'}
        <button type="button" class="btn text" onclick={() => (corruptDismissed = true)}>{t('ok')}</button>
      {/if}
    </div>
  {/if}
  {#if app.saveFailed}
    <div class="banner" role="alert"><p>{t('saveFailed')}</p></div>
  {/if}

  {#if isReadOnly()}
    <!-- Nothing can be saved without overwriting data we cannot read: no editing at all. -->
  {:else if session}
    {#key session.id}
      <SessionView {session} />
    {/key}
  {:else}
    <Home />
  {/if}
</div>

<ConfirmHost />

<style>
  .page {
    max-width: var(--measure);
    margin: 0 auto;
    padding: 0 1rem env(safe-area-inset-bottom);
  }
  .banner {
    display: flex;
    gap: 0.75rem;
    align-items: center;
    margin-top: 0.75rem;
    padding: 0.75rem 1rem;
    border: 1px solid var(--danger);
    border-radius: var(--radius);
  }
  .banner p {
    flex: 1;
  }
</style>
