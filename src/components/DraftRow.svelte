<script lang="ts">
  import { persist, t } from '../lib/app.svelte';
  import { parsePrice, parseQuantity } from '../lib/money';
  import { commitDraft } from '../lib/model';
  import type { Session } from '../lib/types';
  import Icon from './Icon.svelte';

  let { session }: { session: Session } = $props();

  let name = $state('');
  let qty = $state('');
  let price = $state('');
  let priceInvalid = $state(false);
  let qtyInvalid = $state(false);
  let row: HTMLDivElement | undefined = $state();
  let nameInput: HTMLInputElement | undefined = $state();

  // The session prop is gone by the time teardown runs; keep the last one seen.
  let lastSession: Session | undefined;
  $effect.pre(() => {
    lastSession = session;
  });
  const target = (): Session | undefined => session ?? lastSession;

  const DRAFT_KEY = 'slc:draft';
  const pending = () => name.trim() !== '' || price.trim() !== '' || qty.trim() !== '';

  // A draft typed before the app was backgrounded and killed comes back on the next launch.
  function restoreDraft() {
    try {
      const saved = JSON.parse(localStorage.getItem(DRAFT_KEY) ?? 'null');
      if (saved?.sessionId === target()?.id) {
        name = String(saved.name ?? '');
        qty = String(saved.qty ?? '');
        price = String(saved.price ?? '');
      }
    } catch {
      /* no saved draft */
    }
  }
  restoreDraft();

  function rememberDraft() {
    try {
      if (pending()) localStorage.setItem(DRAFT_KEY, JSON.stringify({ sessionId: target()?.id, name, qty, price }));
      else localStorage.removeItem(DRAFT_KEY);
    } catch {
      /* storage unavailable */
    }
  }

  $effect(() => {
    // Switching apps keeps the draft as typed; closing the page or leaving the session saves it.
    const onVisibility = () => {
      if (document.visibilityState === 'hidden') rememberDraft();
    };
    const onHide = () => {
      if (pending()) commit(false);
    };
    document.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('pagehide', onHide);
    return () => {
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('pagehide', onHide);
      onHide();
    };
  });

  function commit(refocus: boolean) {
    priceInvalid = !parsePrice(price).ok;
    qtyInvalid = !parseQuantity(qty).ok;
    if (priceInvalid || qtyInvalid) {
      rememberDraft();
      return;
    }
    const s = target();
    if (!s) return;
    const r = commitDraft(s, name, price, new Date(), qty);
    if (r.kind === 'added') {
      persist();
      name = qty = price = '';
    }
    rememberDraft();
    if (refocus) nameInput?.focus();
  }

  function onkeydown(e: KeyboardEvent) {
    if (e.key === 'Enter') {
      e.preventDefault();
      commit(true);
    }
  }

  function onfocusout(e: FocusEvent) {
    const next = e.relatedTarget as Node | null;
    if (next && row?.contains(next)) return;
    // The window lost focus (another app, a notification): keep the draft as typed.
    if (!document.hasFocus() || document.visibilityState === 'hidden') return;
    commit(false);
  }
</script>

<div class="row draft" bind:this={row} {onfocusout}>
  <input
    bind:this={nameInput}
    bind:value={name}
    {onkeydown}
    class="field"
    type="text"
    autocomplete="off"
    enterkeyhint="done"
    maxlength="500"
    placeholder={t('newItemName')}
    aria-label={t('itemName')}
  />
  <input
    bind:value={qty}
    {onkeydown}
    oninput={() => (qtyInvalid = false)}
    class="field num qty"
    type="text"
    inputmode="decimal"
    autocomplete="off"
    enterkeyhint="done"
    placeholder="1"
    aria-label={t('quantity')}
    aria-invalid={qtyInvalid}
  />
  <input
    bind:value={price}
    {onkeydown}
    oninput={() => (priceInvalid = false)}
    class="field num price"
    type="text"
    inputmode="decimal"
    autocomplete="off"
    enterkeyhint="done"
    placeholder={t('price')}
    aria-label={t('price')}
    aria-invalid={priceInvalid}
  />
  <button type="button" class="icon-btn add" aria-label={t('addItem')} onclick={() => commit(true)}>
    <Icon name="plus" />
  </button>
  {#if priceInvalid || qtyInvalid}
    <p class="error" role="alert">{t(priceInvalid ? 'invalidPrice' : 'invalidQuantity')}</p>
  {/if}
</div>

<style>
  .row {
    display: grid;
    grid-template-columns: minmax(0, 1fr) 3.25rem 5.75rem 44px;
    gap: 0.375rem;
    align-items: center;
    padding: 0.75rem 0;
    border-bottom: 1px solid var(--rule);
  }
  .qty,
  .price {
    text-align: right;
    padding-inline: 0.5rem;
  }
  .add {
    border: 1px solid var(--rule);
  }
  .error {
    grid-column: 1 / -1;
    color: var(--danger);
    font-size: 0.875rem;
  }
</style>
