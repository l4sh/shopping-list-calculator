<script lang="ts">
  import { dialogs } from '../lib/dialog.svelte';

  let dlg: HTMLDialogElement | undefined = $state();
  const req = $derived(dialogs.current);

  $effect(() => {
    if (req && dlg && !dlg.open) dlg.showModal();
  });

  function finish(ok: boolean) {
    const r = dialogs.current;
    dialogs.current = null;
    dlg?.close();
    r?.resolve(ok);
  }
</script>

{#if req}
  <dialog
    bind:this={dlg}
    class="confirm"
    aria-labelledby="confirm-title"
    aria-describedby={req.body ? 'confirm-body' : undefined}
    oncancel={(e) => {
      e.preventDefault();
      finish(false);
    }}
  >
    <div class="inner">
      <h2 id="confirm-title">{req.title}</h2>
      {#if req.body}<p id="confirm-body">{req.body}</p>{/if}
      <div class="actions">
        {#if req.cancelLabel}
          <button type="button" class="btn secondary" onclick={() => finish(false)}>{req.cancelLabel}</button>
        {/if}
        <button type="button" class="btn" class:danger={req.danger} onclick={() => finish(true)}>
          {req.confirmLabel}
        </button>
      </div>
    </div>
  </dialog>
{/if}

<style>
  .inner {
    padding: 1.25rem;
  }
  h2 {
    font-size: 1.125rem;
  }
  p {
    margin-top: 0.5rem;
  }
  .actions {
    display: flex;
    justify-content: flex-end;
    gap: 0.5rem;
    margin-top: 1.25rem;
  }
</style>
