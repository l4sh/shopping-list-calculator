<script lang="ts">
  import { app, goHome, t } from '../lib/app.svelte';
  import { formatDate } from '../lib/i18n';
  import { formatCents } from '../lib/money';
  import { cartItems, returnedItems, storeName, totals } from '../lib/model';
  import type { Session } from '../lib/types';
  import DraftRow from '../components/DraftRow.svelte';
  import Icon from '../components/Icon.svelte';
  import ItemRow from '../components/ItemRow.svelte';
  import ReturnSheet from '../components/ReturnSheet.svelte';
  import SettingsSheet from '../components/SettingsSheet.svelte';

  let { session }: { session: Session } = $props();

  let settingsOpen = $state(false);
  let returnOpen = $state(false);

  const sum = $derived(totals(session));
  const cart = $derived(cartItems(session));
  const back = $derived(returnedItems(session));
  const store = $derived(storeName(app.doc, session.storeId));
</script>

<header class="top">
  <button type="button" class="icon-btn" aria-label={t('back')} onclick={goHome}>
    <Icon name="back" />
  </button>
  <div class="meta">
    <h1>{store ?? t('noStore')}</h1>
    <p class="muted">{formatDate(session.date, app.doc.settings.lang)}</p>
  </div>
  <button type="button" class="icon-btn" aria-label={t('sessionSettings')} onclick={() => (settingsOpen = true)}>
    <Icon name="settings" />
  </button>
</header>

{#if session.description.trim()}
  <p class="desc">{session.description}</p>
{/if}

<section class="estimate" aria-live="polite">
  <div>
    <p class="label muted">{t('estimate')}</p>
    <p class="total num">{formatCents(sum.cart)}</p>
    {#if sum.unconfirmed > 0}
      <p class="note">
        {t('unconfirmedCount', { n: sum.unconfirmed })}{#if sum.withoutPrice > 0}{' · '}{t('withoutPriceCount', {
            n: sum.withoutPrice,
          })}{/if}
      </p>
    {/if}
  </div>
  {#if cart.length > 0}
    <button type="button" class="btn secondary" onclick={() => (returnOpen = true)}>{t('estimateReturn')}</button>
  {/if}
</section>

<section class="items" aria-label={t('items')}>
  <DraftRow {session} />
  {#each cart as item (item.id)}
    <ItemRow {item} {session} />
  {/each}
</section>

{#if back.length > 0}
  <section class="returned">
    <h2>
      <span>{t('returned')}</span>
      <span class="num">{formatCents(sum.returned)}</span>
    </h2>
    {#each back as item (item.id)}
      <ItemRow {item} {session} />
    {/each}
  </section>
{/if}

<SettingsSheet bind:open={settingsOpen} {session} />
<ReturnSheet bind:open={returnOpen} {session} />

<style>
  .top {
    display: flex;
    align-items: center;
    gap: 0.5rem;
    padding: 0.75rem 0 0.5rem;
    margin-inline: -0.625rem;
  }
  .meta {
    flex: 1;
    min-width: 0;
  }
  h1 {
    font-size: 1.125rem;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .meta p {
    font-size: 0.875rem;
  }
  .desc {
    margin: 0 0 0.5rem;
    white-space: pre-line;
    overflow-wrap: anywhere;
  }
  .estimate {
    display: flex;
    align-items: flex-end;
    justify-content: space-between;
    gap: 1rem;
    flex-wrap: wrap;
    padding: 1rem 0;
    border-top: 1px solid var(--rule);
    border-bottom: 1px solid var(--rule);
  }
  .label {
    font-size: 0.875rem;
  }
  .total {
    font-size: 2.5rem;
    font-weight: 700;
    line-height: 1.1;
    letter-spacing: -0.02em;
  }
  .note {
    margin-top: 0.25rem;
    font-size: 0.8125rem;
  }
  .items {
    margin-bottom: 2rem;
  }
  .returned {
    padding-bottom: 3rem;
  }
  .returned h2 {
    display: flex;
    justify-content: space-between;
    padding: 0.75rem 0 0.5rem;
    font-size: 1rem;
    border-bottom: 1px solid var(--rule);
  }
</style>
