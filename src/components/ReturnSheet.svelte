<script lang="ts">
  import { SvelteSet } from 'svelte/reactivity';
  import { persist, t } from '../lib/app.svelte';
  import { formatCents, formatQuantity } from '../lib/money';
  import { applyReturn, cartItems, itemTotal, returnEstimate } from '../lib/model';
  import type { Session } from '../lib/types';
  import Sheet from './Sheet.svelte';

  let { open = $bindable(false), session }: { open: boolean; session: Session } = $props();

  const selected = new SvelteSet<string>();
  const items = $derived(cartItems(session));
  // Ignore selections whose item left the cart (another tab returned or deleted it).
  const chosen = $derived(new Set(items.filter((i) => selected.has(i.id)).map((i) => i.id)));
  const est = $derived(returnEstimate(session, chosen));

  $effect(() => {
    if (!open) selected.clear();
  });

  function toggle(id: string, on: boolean) {
    if (on) selected.add(id);
    else selected.delete(id);
  }

  function apply() {
    applyReturn(session, chosen, new Date());
    persist();
    open = false;
  }
</script>

<Sheet bind:open title={t('estimateReturn')}>
  <dl class="figures">
    <div>
      <dt>{t('cartAfterReturn')}</dt>
      <dd class="num">{formatCents(est.after)}</dd>
    </div>
    <div>
      <dt>{t('toReturn')}</dt>
      <dd class="num">{formatCents(est.toReturn)}</dd>
    </div>
  </dl>

  {#if items.length === 0}
    <p class="muted">{t('nothingInCart')}</p>
  {:else}
    <p class="muted hint">{t('selectToReturn')}</p>
    <ul>
      {#each items as item (item.id)}
        <li>
          <label>
            <input
              type="checkbox"
              checked={selected.has(item.id)}
              onchange={(e) => toggle(item.id, e.currentTarget.checked)}
            />
            <span class="name">
              {item.name || t('unnamedItem')}
              {#if item.quantity !== 1}<span class="muted num"> × {formatQuantity(item.quantity)}</span>{/if}
            </span>
            <span class="num">{item.priceCents === null ? '—' : formatCents(itemTotal(item))}</span>
          </label>
        </li>
      {/each}
    </ul>
  {/if}

  {#snippet footer()}
    <button type="button" class="btn secondary" onclick={() => (open = false)}>{t('cancel')}</button>
    <button type="button" class="btn" disabled={chosen.size === 0} onclick={apply}>{t('applyReturn')}</button>
  {/snippet}
</Sheet>

<style>
  .figures {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 1rem;
    margin: 0 0 1rem;
  }
  dt {
    font-size: 0.875rem;
    color: var(--ink-2);
  }
  dd {
    margin: 0;
    font-size: 1.5rem;
    font-weight: 700;
  }
  .hint {
    font-size: 0.875rem;
    margin-bottom: 0.25rem;
  }
  ul {
    list-style: none;
    margin: 0;
    padding: 0;
    border-top: 1px solid var(--rule);
  }
  li {
    border-bottom: 1px solid var(--rule);
  }
  label {
    display: flex;
    align-items: center;
    gap: 0.75rem;
    min-height: 48px;
    padding: 0.25rem 0;
    cursor: pointer;
  }
  input[type='checkbox'] {
    width: 1.25rem;
    height: 1.25rem;
    flex: none;
    accent-color: var(--accent);
  }
  .name {
    flex: 1;
    min-width: 0;
    overflow-wrap: anywhere;
  }
</style>
