<script lang="ts">
  import { persist, t } from '../lib/app.svelte';
  import { ask } from '../lib/dialog.svelte';
  import { formatCents, formatQuantity } from '../lib/money';
  import { deleteItem, editItem, itemTotal, setReturned } from '../lib/model';
  import type { Item, Session } from '../lib/types';
  import Icon from './Icon.svelte';

  let { item, session }: { item: Item; session: Session } = $props();

  const fmtPrice = (c: number | null) => (c === null ? '' : formatCents(c));

  let name = $state('');
  let qty = $state('');
  let price = $state('');
  let invalid = $state(false);
  let menuOpen = $state(false);
  let row: HTMLDivElement | undefined = $state();
  let menuButton: HTMLButtonElement | undefined = $state();
  let menu: HTMLDivElement | undefined = $state();
  let editing = false;
  // The item prop is gone by the time teardown runs; keep the last one seen.
  let lastItem: Item | undefined;
  $effect.pre(() => {
    lastItem = item;
  });
  // Field values when editing began: fields the user did not touch keep the latest stored value,
  // so a change saved by another tab meanwhile is not written back over.
  let orig = { name: '', qty: '', price: '' };

  // Show the stored values whenever they change, unless the user is typing in this row.
  $effect(() => {
    const n = item.name;
    const q = formatQuantity(item.quantity);
    const p = fmtPrice(item.priceCents);
    if (editing) return;
    name = n;
    qty = q;
    price = p;
  });

  const label = $derived(item.name || t('unnamedItem'));
  const returned = $derived(item.returnedAt !== null);

  function revert() {
    const it = item ?? lastItem;
    if (!it) return;
    name = it.name;
    qty = formatQuantity(it.quantity);
    price = fmtPrice(it.priceCents);
    invalid = false;
  }

  function commit(onInvalid: 'mark' | 'revert') {
    const it = item ?? lastItem;
    if (!it) return false;
    const r = editItem(
      it,
      name === orig.name ? it.name : name,
      price === orig.price ? fmtPrice(it.priceCents) : price,
      qty === orig.qty ? formatQuantity(it.quantity) : qty,
    );
    if (r === 'invalid') {
      if (onInvalid === 'mark') invalid = true;
      else revert();
      return false;
    }
    if (r === 'saved') persist();
    revert();
    orig = { name, qty, price };
    return true;
  }

  function onkeydown(e: KeyboardEvent) {
    if (e.key === 'Enter') {
      e.preventDefault();
      if (commit('mark')) (e.currentTarget as HTMLInputElement).blur();
    } else if (e.key === 'Escape') {
      revert();
      (e.currentTarget as HTMLInputElement).blur();
    }
  }

  function onfocusin(e: FocusEvent) {
    if ((e.target as HTMLElement).tagName === 'INPUT' && !editing) {
      editing = true;
      orig = { name, qty, price };
    }
  }

  function onfocusout(e: FocusEvent) {
    const next = e.relatedTarget as Node | null;
    if (next && row?.contains(next) && (next as HTMLElement).tagName === 'INPUT') return;
    if (editing) {
      editing = false;
      commit('revert');
    }
  }

  // Leaving the session or closing the page mid-edit still saves the edit.
  $effect(() => {
    const onHide = () => {
      if (editing) {
        editing = false;
        commit('revert');
      }
    };
    window.addEventListener('pagehide', onHide);
    return () => {
      window.removeEventListener('pagehide', onHide);
      onHide();
    };
  });

  /* ---------- menu ---------- */

  function toggleMenu() {
    menuOpen = !menuOpen;
  }

  $effect(() => {
    if (!menuOpen) return;
    menu?.querySelector<HTMLButtonElement>('button')?.focus();
    const close = (e: PointerEvent) => {
      if (!menu?.contains(e.target as Node) && !menuButton?.contains(e.target as Node)) menuOpen = false;
    };
    document.addEventListener('pointerdown', close);
    return () => document.removeEventListener('pointerdown', close);
  });

  function menuKeys(e: KeyboardEvent) {
    const items = [...(menu?.querySelectorAll<HTMLButtonElement>('button') ?? [])];
    const i = items.indexOf(document.activeElement as HTMLButtonElement);
    if (e.key === 'Escape') {
      e.preventDefault();
      menuOpen = false;
      menuButton?.focus();
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      items[(i + 1) % items.length]?.focus();
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      items[(i - 1 + items.length) % items.length]?.focus();
    } else if (e.key === 'Tab') {
      menuOpen = false;
    }
  }

  function closeMenu() {
    menuOpen = false;
    menuButton?.focus();
  }

  function toggleUnconfirmed() {
    item.unconfirmed = !item.unconfirmed;
    persist();
    closeMenu();
  }

  async function toggleReturn() {
    closeMenu();
    const ok = await ask(
      returned
        ? {
            title: t('confirmUndoReturnTitle'),
            body: t('confirmUndoReturnBody', { name: label }),
            confirmLabel: t('undoReturn'),
            cancelLabel: t('cancel'),
          }
        : {
            title: t('confirmReturnTitle'),
            body: t('confirmReturnBody', { name: label }),
            confirmLabel: t('returnItem'),
            cancelLabel: t('cancel'),
          },
    );
    if (!ok) return;
    setReturned(item, !returned, new Date());
    persist();
  }

  async function remove() {
    closeMenu();
    const ok = await ask({
      title: t('confirmDeleteItemTitle'),
      body: t('confirmDeleteItemBody', { name: label }),
      confirmLabel: t('delete'),
      cancelLabel: t('cancel'),
      danger: true,
    });
    if (!ok) return;
    deleteItem(session, item.id);
    persist();
  }
</script>

<div class="row" bind:this={row} {onfocusin} {onfocusout}>
  <input
    bind:value={name}
    {onkeydown}
    class="cell"
    type="text"
    autocomplete="off"
    enterkeyhint="done"
    maxlength="500"
    placeholder={t('unnamedItem')}
    aria-label={t('itemName')}
  />
  <input
    bind:value={qty}
    {onkeydown}
    oninput={() => (invalid = false)}
    class="cell num qty"
    type="text"
    inputmode="decimal"
    autocomplete="off"
    enterkeyhint="done"
    aria-label={`${t('quantity')}: ${label}`}
    aria-invalid={invalid}
  />
  <input
    bind:value={price}
    {onkeydown}
    oninput={() => (invalid = false)}
    class="cell num price"
    type="text"
    inputmode="decimal"
    autocomplete="off"
    enterkeyhint="done"
    placeholder="—"
    aria-label={`${t('price')}: ${label}`}
    aria-invalid={invalid}
  />
  <div class="menu-wrap">
    <button
      bind:this={menuButton}
      type="button"
      class="icon-btn"
      aria-haspopup="menu"
      aria-expanded={menuOpen}
      aria-label={t('itemActions', { name: label })}
      onclick={toggleMenu}
    >
      <Icon name="dots" />
    </button>
    {#if menuOpen}
      <div class="menu" role="menu" tabindex="-1" bind:this={menu} onkeydown={menuKeys}>
        {#if !returned}
          <button type="button" role="menuitem" onclick={toggleUnconfirmed}>
            {item.unconfirmed ? t('markConfirmed') : t('markUnconfirmed')}
          </button>
        {/if}
        <button type="button" role="menuitem" onclick={toggleReturn}>
          {returned ? t('undoReturn') : t('returnItem')}
        </button>
        <button type="button" role="menuitem" class="danger-item" onclick={remove}>{t('delete')}</button>
      </div>
    {/if}
  </div>

  {#if invalid || item.unconfirmed || item.quantity !== 1}
    <div class="meta">
      {#if invalid}
        <span class="error" role="alert">{t('invalidValue')}</span>
      {/if}
      {#if item.unconfirmed && !returned}
        <span class="badge">{t('unconfirmed')}</span>
      {/if}
      {#if item.quantity !== 1 && item.priceCents !== null}
        <span class="line num muted">
          {formatQuantity(item.quantity)} × {formatCents(item.priceCents)} = <strong>{formatCents(itemTotal(item))}</strong>
        </span>
      {/if}
    </div>
  {/if}
</div>

<style>
  .row {
    display: grid;
    grid-template-columns: minmax(0, 1fr) 3.25rem 5.75rem 44px;
    gap: 0.375rem;
    align-items: center;
    padding: 0.375rem 0;
    border-bottom: 1px solid var(--rule);
  }
  .cell {
    width: 100%;
    min-height: 44px;
    padding: 0.5rem;
    border: 1px solid transparent;
    border-radius: var(--radius);
    background: transparent;
  }
  .cell:hover {
    border-color: var(--rule);
  }
  .cell:focus {
    outline: none;
    border-color: var(--accent);
    box-shadow: 0 0 0 1px var(--accent);
    background: var(--paper);
  }
  .cell[aria-invalid='true'] {
    border-color: var(--danger);
    box-shadow: 0 0 0 1px var(--danger);
  }
  .qty,
  .price {
    text-align: right;
  }
  .price {
    font-weight: 600;
  }
  .meta {
    grid-column: 1 / -1;
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0.5rem;
    padding: 0 0.5rem 0.375rem;
    font-size: 0.8125rem;
  }
  .line {
    margin-left: auto;
    padding-right: calc(44px + 0.375rem);
  }
  .line strong {
    color: var(--ink);
  }
  .error {
    color: var(--danger);
  }
  .menu-wrap {
    position: relative;
  }
  .menu {
    position: absolute;
    right: 0;
    top: calc(100% + 4px);
    z-index: 10;
    min-width: 13rem;
    padding: 0.25rem 0;
    border: 1px solid var(--rule);
    border-radius: var(--radius);
    background: var(--paper);
  }
  .menu button {
    display: block;
    width: 100%;
    min-height: 44px;
    padding: 0.5rem 1rem;
    border: 0;
    background: transparent;
    text-align: left;
    cursor: pointer;
  }
  .menu button:hover,
  .menu button:focus-visible {
    background: var(--paper-2);
    outline: none;
  }
  .menu .danger-item {
    color: var(--danger);
  }
  @media (prefers-reduced-motion: no-preference) {
    .menu {
      animation: menu-in 150ms ease-out;
    }
  }
  @keyframes menu-in {
    from {
      opacity: 0;
      transform: translateY(-4px);
    }
  }
</style>
