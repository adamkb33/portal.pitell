import { useOutletContext } from 'react-router';
import type { MarketingRecipientDto } from '~/api/generated';
import type { SmsDraft, SmsStep } from './sms-flow';

/** What the Ny SMS layout shares with its three steps: the unfinished SMS and the audience. */
export type SmsDraftContext = {
  draft: SmsDraft;
  update: (changes: Partial<SmsDraft>) => void;
  goTo: (step: SmsStep) => void;
  /** Every customer who said yes to SMS, so some can be left out. */
  customers: MarketingRecipientDto[];
  recipients: number;
  /** Fills {{companyName}} in the preview and the character count. */
  companyName: string;
  /** Where the unsubscribe link in every SMS points. */
  unsubscribeBaseUrl: string;
  /** After sending: forget the unfinished SMS in this browser. */
  discardDraft: () => void;
};

export const useSmsDraft = () => useOutletContext<SmsDraftContext>();
