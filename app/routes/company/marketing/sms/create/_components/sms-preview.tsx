import type { ReactNode } from 'react';
import { cn } from '~/ui';
import { SMS_SENDER, unsubscribeLine } from '../_utils/sms-flow';

/**
 * The SMS as the customer gets it: the sender their phone shows, the message as a received bubble with the merge fields
 * filled in, and the unsubscribe line the backend adds to every message.
 */
export function SmsPreview({
  text,
  unsubscribeBaseUrl,
  action,
  framed = true,
}: {
  /** The message with merge fields filled in. */
  text: string;
  unsubscribeBaseUrl: string;
  /** In a row on top, e.g. "Endre". */
  action?: ReactNode;
  /** A card of its own; off inside a sheet, which is already a surface. */
  framed?: boolean;
}) {
  return (
    <div className={cn('bg-background', framed && 'overflow-hidden rounded-xl border border-border')}>
      {action ? (
        <div className="flex min-h-12 items-center gap-2 border-b border-border py-1.5 pr-2 pl-4">
          <span className="flex-1 text-[13px] text-text-secondary">SMS-en</span>
          {action}
        </div>
      ) : null}
      <div className="px-4 pt-4 pb-5">
        <p className="mb-4 flex flex-col items-center gap-1 text-xs font-semibold text-text-primary">
          <span
            aria-hidden
            className="grid size-9 place-items-center rounded-full bg-surface-variant-1 text-[15px] text-text-secondary"
          >
            {SMS_SENDER.charAt(0)}
          </span>
          {SMS_SENDER}
        </p>
        <p className="max-w-[85%] rounded-[18px] rounded-bl-[4px] bg-sms-bubble px-3 py-2 text-[15px] leading-snug break-words whitespace-pre-wrap text-text-primary">
          {text.trim() ? text : <span className="text-text-secondary">Meldingen din vises her.</span>}
          <span className="mt-1.5 block text-[13px] break-all text-text-secondary">
            {unsubscribeLine(unsubscribeBaseUrl)}
          </span>
        </p>
        <p className="mt-1.5 text-xs text-text-secondary">Nå</p>
      </div>
    </div>
  );
}
