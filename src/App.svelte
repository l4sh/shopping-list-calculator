<script lang="ts">
  import { app, startRouter, t } from './lib/app.svelte';
  import ConfirmHost from './components/ConfirmHost.svelte';
  import Home from './views/Home.svelte';
  import SessionView from './views/SessionView.svelte';

  startRouter();

  let corruptDismissed = $state(false);

  const session = $derived(
    app.view.name === 'session' ? app.doc.sessions.find((s) => s.id === (app.view as { sessionId: string }).sessionId) : undefined,
  );

  $effect(() => {
    document.documentElement.lang = app.doc.settings.lang;
    document.title = t('appName');
  });
</script>

<div class="page">
  {#if app.loadError === 'newer' || (app.loadError === 'corrupt' && !corruptDismissed)}
    <div class="banner" role="alert">
      <p>{t(app.loadError === 'newer' ? 'loadNewer' : 'loadCorrupt')}</p>
      {#if app.loadError === 'corrupt'}
        <button type="button" class="btn text" onclick={() => (corruptDismissed = true)}>{t('ok')}</button>
      {/if}
    </div>
  {/if}

  {#if session}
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
