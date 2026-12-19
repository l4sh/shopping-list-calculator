<script lang="ts">
  import { app, persist, t } from '../lib/app.svelte';
  import { createStore, filterStores, findStore, storeName } from '../lib/model';
  import type { Session } from '../lib/types';

  let { session }: { session: Session } = $props();

  const current = $derived(storeName(app.doc, session.storeId) ?? '');
  let query = $state('');
  let dirty = $state(false);
  let open = $state(false);
  let active = $state(-1);
  let input: HTMLInputElement | undefined = $state();

  $effect(() => {
    if (!open) query = current;
  });

  const options = $derived(filterStores(app.doc, dirty ? query : ''));
  const canCreate = $derived(query.trim() !== '' && !findStore(app.doc, query));

  function select(id: string | null) {
    session.storeId = id;
    persist();
    close();
  }

  function create() {
    const s = createStore(app.doc, query, new Date());
    if (s) select(s.id);
  }

  function close() {
    open = false;
    dirty = false;
    active = -1;
    query = current;
  }

  function onkeydown(e: KeyboardEvent) {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      open = true;
      active = Math.min(active + 1, options.length - 1);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      active = Math.max(active - 1, -1);
    } else if (e.key === 'Enter') {
      e.preventDefault();
      // Enter picks the highlighted match, else the exact or first match; it creates a store
      // only when nothing matches. The Create button creates one regardless.
      const exact = findStore(app.doc, query);
      if (open && active >= 0 && options[active]) select(options[active].id);
      else if (exact) select(exact.id);
      else if (query.trim() === '') select(null);
      else if (dirty && options.length > 0) select(options[0].id);
      else if (canCreate) create();
    } else if (e.key === 'Escape') {
      if (open) {
        e.preventDefault();
        e.stopPropagation();
        close();
      }
    }
  }
</script>

<label class="label" for="store-input">{t('store')}</label>
<div class="combo">
  <div class="input-row">
    <input
      bind:this={input}
      id="store-input"
      class="field"
      type="text"
      role="combobox"
      autocomplete="off"
      maxlength="200"
      aria-expanded={open}
      aria-controls="store-list"
      aria-autocomplete="list"
      aria-activedescendant={open && active >= 0 ? `store-opt-${active}` : undefined}
      placeholder={t('searchStores')}
      bind:value={query}
      onfocus={() => (open = true)}
      oninput={() => {
        dirty = true;
        open = true;
        active = -1;
      }}
      onblur={() => setTimeout(() => open && close(), 120)}
      {onkeydown}
    />
    {#if canCreate}
      <button type="button" class="btn" onmousedown={(e) => e.preventDefault()} onclick={create}>
        {t('createStore')}
      </button>
    {/if}
  </div>
  {#if open}
    <ul id="store-list" role="listbox" aria-label={t('store')}>
      {#if !dirty}
        <li role="presentation">
          <button
            type="button"
            tabindex="-1"
            class="opt muted"
            onmousedown={(e) => e.preventDefault()}
            onclick={() => select(null)}>{t('noStore')}</button
          >
        </li>
      {/if}
      {#each options as s, i (s.id)}
        <li
          id={`store-opt-${i}`}
          role="option"
          aria-selected={s.id === session.storeId}
          class:active={i === active}
        >
          <button
            type="button"
            tabindex="-1"
            class="opt"
            onmousedown={(e) => e.preventDefault()}
            onclick={() => select(s.id)}>{s.name}</button
          >
        </li>
      {:else}
        {#if dirty}<li class="none muted" role="presentation">{t('noMatchingStores')}</li>{/if}
      {/each}
    </ul>
  {/if}
</div>

<style>
  .input-row {
    display: flex;
    gap: 0.5rem;
  }
  .input-row .field {
    flex: 1;
    min-width: 0;
  }
  ul {
    list-style: none;
    margin: 0.25rem 0 0;
    padding: 0.25rem 0;
    max-height: 14rem;
    overflow-y: auto;
    border: 1px solid var(--rule);
    border-radius: var(--radius);
  }
  .opt {
    display: block;
    width: 100%;
    min-height: 44px;
    padding: 0.5rem 0.75rem;
    border: 0;
    background: transparent;
    text-align: left;
    cursor: pointer;
  }
  .opt:hover,
  .active .opt {
    background: var(--paper-2);
  }
  [aria-selected='true'] .opt {
    font-weight: 600;
  }
  .none {
    padding: 0.5rem 0.75rem;
  }
</style>
