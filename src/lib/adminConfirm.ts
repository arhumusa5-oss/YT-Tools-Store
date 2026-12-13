export interface AdminConfirmDetail {
  message: string;
  title?: string;
  confirmLabel?: string;
  destructive?: boolean;
  resolve: (value: boolean) => void;
}

export const ADMIN_CONFIRM_EVENT = 'yt_admin_confirm';

/**
 * Triggers the built-in Creator Core Glass confirm modal inside AdminLayout.
 */
export function adminConfirm(
  message: string,
  options?: {
    title?: string;
    confirmLabel?: string;
    destructive?: boolean;
  }
): Promise<boolean> {
  if (typeof window === 'undefined') return Promise.resolve(false);
  return new Promise<boolean>((resolve) => {
    const detail: AdminConfirmDetail = {
      message,
      title: options?.title,
      confirmLabel: options?.confirmLabel,
      destructive: options?.destructive ?? true,
      resolve,
    };
    window.dispatchEvent(new CustomEvent(ADMIN_CONFIRM_EVENT, { detail }));
  });
}
