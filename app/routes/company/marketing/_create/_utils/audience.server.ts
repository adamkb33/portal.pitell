import {
  CompanyUserMarketingCampaignController,
  CompanyUserMarketingRecipientController,
  type MarketingRecipientDto,
} from '~/api/generated';
import { resolveErrorPayload } from '~/lib/api-error';
import type { CampaignChannel } from '../../_utils/campaigns';

/**
 * Who a new campaign on the channel can go to: the number of customers who said yes, and every one of them (all pages),
 * so Send can leave some out. A failure is returned, not thrown, so the flow shows a calm notice.
 */
export async function loadAudience(channel: CampaignChannel) {
  try {
    const response = await CompanyUserMarketingCampaignController.audienceCount({ query: { channel } });
    const customers: MarketingRecipientDto[] = [];
    let page = 0;
    let totalPages = 1;
    do {
      const recipients = await CompanyUserMarketingRecipientController.recipients({
        query: { channel, page, size: 100 },
      });
      customers.push(...(recipients.data?.data ?? []));
      totalPages = recipients.data?.meta?.pagination?.totalPages ?? 1;
      page += 1;
    } while (page < totalPages);
    return { customers, recipients: (response.data?.data?.eligibleCount ?? 0) as number | null, error: null };
  } catch (error) {
    const { message } = resolveErrorPayload(error, 'Kunne ikke hente antall mottakere');
    return { customers: [] as MarketingRecipientDto[], recipients: null, error: message };
  }
}
