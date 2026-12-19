<script lang="ts">
  import type { Snippet } from 'svelte';

  let {
    open = $bindable(false),
    title,
    children,
    footer,
  }: { open: boolean; title: string; children: Snippet; footer?: Snippet } = $props();

  let dlg: HTMLDialogElement | undefined = $state();
  const id = `sheet-${Math.random().toString(36).slice(2)}`;

  $effect(() => {
    if (!dlg) return;
    if (open && !dlg.open) {
      dlg.showModal();
      // Start on the heading so no field grabs focus (and the phone keyboard) on open.
      dlg.querySelector<HTMLElement>('h2')?.focus();
    }
    if (!open && dlg.open) dlg.close();
  });
</script>

<dialog
  bind:this={dlg}
  class="sheet"
  aria-labelledby={id}
  onclose={() => (open = false)}
  onclick={(e) => {
    if (e.target === dlg) open = false;
  }}
>
  {#if open}
    <div class="wrap">
      <h2 {id} tabindex="-1">{title}</h2>
      <div class="body">{@render children()}</div>
      {#if footer}<div class="footer">{@render footer()}</div>{/if}
    </div>
  {/if}
</dialog>

<style>
  .wrap {
    display: flex;
    flex-direction: column;
    max-height: 92dvh;
  }
  h2:focus {
    outline: none;
  }
  h2 {
    padding: 1rem 1.25rem 0.75rem;
    font-size: 1.125rem;
    border-bottom: 1px solid var(--rule);
  }
  .body {
    padding: 1rem 1.25rem;
    overflow-y: auto;
  }
  .footer {
    display: flex;
    justify-content: flex-end;
    gap: 0.5rem;
    padding: 0.75rem 1.25rem calc(0.75rem + env(safe-area-inset-bottom));
    border-top: 1px solid var(--rule);
  }
</style>
