export interface DialogRequest {
  title: string;
  body?: string;
  confirmLabel: string;
  /** null shows a single button (an alert). */
  cancelLabel: string | null;
  danger?: boolean;
  resolve: (ok: boolean) => void;
}

export const dialogs = $state<{ current: DialogRequest | null }>({ current: null });

/** Show a modal confirm dialog; resolves true when the user confirms. */
export function ask(opts: Omit<DialogRequest, 'resolve'>): Promise<boolean> {
  dialogs.current?.resolve(false);
  return new Promise((resolve) => {
    dialogs.current = { ...opts, resolve };
  });
}
