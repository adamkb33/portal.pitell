import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  audienceCount: vi.fn(),
  recipients: vi.fn(),
  create: vi.fn(),
}));

vi.mock('~/api/generated', () => ({
  CompanyUserSmsCampaignController: { createSmsCampaign: mocks.create },
  CompanyUserMarketingRecipientController: { recipients: mocks.recipients },
  CompanyUserMarketingCampaignController: { audienceCount: mocks.audienceCount },
}));
vi.mock('~/lib/api-error', () => ({
  resolveErrorPayload: (error: { message?: string }, fallback: string) => ({ message: error?.message || fallback }),
}));

import { action, loader } from './company.marketing.sms.create.layout';

const url = 'https://portal.pitell.no/company/marketing/sms/create';

function post(fields: Record<string, string>) {
  const body = new FormData();
  Object.entries(fields).forEach(([key, value]) => body.set(key, value));
  return action({ request: new Request(url, { method: 'POST', body }) } as never);
}

/** `data(...)` results carry the payload and the status separately. */
const unwrap = (result: unknown) => result as { data: Record<string, unknown>; init?: { status?: number } };

beforeEach(() => {
  vi.clearAllMocks();
  vi.unstubAllEnvs();
  mocks.audienceCount.mockResolvedValue({ data: { data: { eligibleCount: 18 } } });
  mocks.recipients.mockResolvedValue({ data: { data: [], meta: { pagination: { totalPages: 1 } } } });
  mocks.create.mockResolvedValue({ data: { data: { id: 42 } } });
});

describe('Ny SMS loader', () => {
  it('loads everyone who said yes to SMS, and where the unsubscribe link points', async () => {
    vi.stubEnv('pitell_PORTAL_BASE_URL', '');
    mocks.recipients
      .mockResolvedValueOnce({ data: { data: [{ userId: 1 }], meta: { pagination: { totalPages: 2 } } } })
      .mockResolvedValueOnce({ data: { data: [{ userId: 2 }] } });
    const result = await loader({ request: new Request(url) } as never);
    expect(result).toMatchObject({ recipients: 18, error: null, unsubscribeBaseUrl: 'https://portal.pitell.no' });
    expect(result.customers.map((customer) => customer.userId)).toEqual([1, 2]);
    expect(mocks.audienceCount).toHaveBeenCalledWith({ query: { channel: 'SMS' } });
    expect(mocks.recipients).toHaveBeenLastCalledWith({ query: { channel: 'SMS', page: 1, size: 100 } });
  });

  it('uses the configured portal address for the unsubscribe link', async () => {
    vi.stubEnv('pitell_PORTAL_BASE_URL', 'https://pitell.no/');
    const result = await loader({ request: new Request(url) } as never);
    expect(result.unsubscribeBaseUrl).toBe('https://pitell.no');
  });

  it('returns an error instead of throwing when the audience cannot be loaded', async () => {
    mocks.audienceCount.mockRejectedValue(new Error('Unavailable'));
    const result = await loader({ request: new Request(url) } as never);
    expect(result).toMatchObject({ recipients: null, error: 'Unavailable' });
  });
});

describe('Ny SMS action', () => {
  it('sends the SMS without the customers left out, then opens its page', async () => {
    const result = await post({
      intent: 'send',
      name: 'Ledige timer',
      body: 'Hei {{givenName}}!',
      excludedUserIds: '[7]',
    });
    expect(mocks.create).toHaveBeenCalledWith({
      body: { name: 'Ledige timer', body: 'Hei {{givenName}}!', excludedUserIds: [7] },
    });
    expect(unwrap(result).data).toEqual({ intent: 'send', campaignId: 42 });
  });

  it('rejects an invalid SMS without calling the backend', async () => {
    const result = unwrap(await post({ intent: 'send', name: 'Fredag', body: '' }));
    expect(mocks.create).not.toHaveBeenCalled();
    expect(result.init?.status).toBe(400);
  });

  it('shows the backend message when sending fails', async () => {
    mocks.create.mockRejectedValue(new Error('Ingen mottakere har gitt samtykke'));
    const result = unwrap(await post({ intent: 'send', name: 'Fredag', body: 'Hei' }));
    expect(result.data).toEqual({ intent: 'send', error: 'Ingen mottakere har gitt samtykke' });
  });

  it('only sends', async () => {
    const result = unwrap(await post({ intent: 'preview', name: 'Fredag', body: 'Hei' }));
    expect(mocks.create).not.toHaveBeenCalled();
    expect(result.init?.status).toBe(400);
  });
});
