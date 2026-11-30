import { z } from 'zod';
import { ROUTES_MAP } from '~/lib/routing/route-tree';
import { fillMergeFields } from './merge-fields';
import { estimateSms } from './sms';
import { CAMPAIGN_LIMITS, smsCampaignCreateSchema } from './sms-campaign.schema';

/** Ny SMS in three steps like Ny e-post (approved sketch 2026-11-30): Mal → Skriv → Send. */
export type SmsStep = 'template' | 'write' | 'send';

export const SMS_STEPS: Array<{ id: SmsStep; label: string }> = [
  { id: 'template', label: 'Velg mal' },
  { id: 'write', label: 'Skriv SMS-en' },
  { id: 'send', label: 'Se over og send' },
];

/** Each step is its own route under Ny SMS (Mal is the index), so back goes one step back. */
const STEP_ROUTE_IDS: Record<SmsStep, string> = {
  template: 'company.marketing.sms.create',
  write: 'company.marketing.sms.create.write',
  send: 'company.marketing.sms.create.send',
};

export function stepHref(step: SmsStep): string {
  return ROUTES_MAP[STEP_ROUTE_IDS[step]].href;
}

export function stepAt(pathname: string): SmsStep {
  const path = pathname.replace(/\/+$/, '');
  return SMS_STEPS.find((step) => stepHref(step.id) === path)?.id ?? 'template';
}

/**
 * The templates fill in a text to start from. Customers get the SMS from "Pitell" (SMS_SENDER), so each starts with
 * the company's name; and each stays under one SMS with the unsubscribe line that is added to every message.
 */
export const SMS_TEMPLATES = {
  openings: {
    label: 'Ledige timer',
    body: '{{companyName}}: Hei {{givenName}}! Vi har ledige timer denne uken. Bestill på pitell.no',
  },
  promotion: {
    label: 'Tilbud',
    body: '{{companyName}}: Hei {{givenName}}! Denne uken får du 20 % rabatt. Bestill på pitell.no',
  },
  personal: {
    label: 'Personlig melding',
    body: '{{companyName}}: Hei {{givenName}}! ',
  },
} as const;
export type SmsTemplate = keyof typeof SMS_TEMPLATES;

/**
 * The sender name the customer's phone shows. Marketing SMS go out with the SMS provider's default sender
 * (`sms.sveve.default-sender` in the backend), not the company's name.
 */
export const SMS_SENDER = 'Pitell';

/** What one SMS unit costs, in øre ex. VAT. */
export const SMS_UNIT_PRICE_ORE = 120;

export const smsDraftSchema = z.object({
  template: z.enum(['openings', 'promotion', 'personal']),
  name: z.string().max(CAMPAIGN_LIMITS.name),
  body: z.string().max(CAMPAIGN_LIMITS.smsBody),
  excludedUserIds: z.array(z.number().int().positive()),
});
export type SmsDraft = z.infer<typeof smsDraftSchema>;

/** A new SMS from a template: its name and text, nobody left out. */
export function defaultSmsDraft(template: SmsTemplate = 'openings'): SmsDraft {
  return { template, name: SMS_TEMPLATES[template].label, body: SMS_TEMPLATES[template].body, excludedUserIds: [] };
}

/** The unfinished SMS saved in this browser; anything unreadable is a fresh SMS. */
export function readDraft(raw: string | null): SmsDraft {
  if (!raw) return defaultSmsDraft();
  try {
    const result = smsDraftSchema.safeParse(JSON.parse(raw));
    return result.success ? result.data : defaultSmsDraft();
  } catch {
    return defaultSmsDraft();
  }
}

/** Whether the user has changed the template's name or text (the template list then marks the template in use). */
export function hasOwnText(draft: SmsDraft): boolean {
  const defaults = defaultSmsDraft(draft.template);
  return draft.name !== defaults.name || draft.body !== defaults.body;
}

/** A saved SMS the user has written in opens at Skriv; an untouched one starts by choosing a template. */
export function startStep(draft: SmsDraft): SmsStep {
  return hasOwnText(draft) ? 'write' : 'template';
}

/**
 * Changing template never throws text away, so it needs no question (as in Ny e-post). The name and the text follow
 * the new template only while they are still the old template's own.
 */
export function switchTemplate(draft: SmsDraft, next: SmsTemplate): SmsDraft {
  const from = SMS_TEMPLATES[draft.template];
  const to = SMS_TEMPLATES[next];
  return {
    ...draft,
    template: next,
    name: draft.name === from.label ? to.label : draft.name,
    body: draft.body === from.body ? to.body : draft.body,
  };
}

/** The text as an example customer (Ola Nordmann) gets it, merge fields filled in. */
export function smsText(body: string, companyName: string): string {
  return fillMergeFields(body, { givenName: 'Ola', familyName: 'Nordmann', companyName });
}

/** Every SMS ends with this line; the backend puts a 22-character token where the preview shows "…". */
export const unsubscribeLine = (baseUrl: string, token = '…') => `Avmeld: ${baseUrl}/u/${token}`;

/** SMS units and characters left, counting the unsubscribe line the backend adds to every message. */
export function measureSms(body: string, companyName: string, unsubscribeBaseUrl: string) {
  return estimateSms(`${smsText(body, companyName)}\n${unsubscribeLine(unsubscribeBaseUrl, 'A'.repeat(22))}`);
}

const nok = new Intl.NumberFormat('nb-NO', { style: 'currency', currency: 'NOK' });

/** The estimated price ex. VAT: every customer gets the same number of units. */
export function formatSmsPrice(units: number, recipients: number): string {
  return nok.format((units * recipients * SMS_UNIT_PRICE_ORE) / 100);
}

/**
 * The one line in the bar saying what's missing first (ui-rules, rule 5), in the schema's own words without the full
 * stop; null when the SMS can be sent.
 */
export function checkDraft(draft: SmsDraft): { missing: string | null } {
  const result = smsCampaignCreateSchema.safeParse({ name: draft.name, body: draft.body });
  return { missing: result.success ? null : (result.error.issues[0]?.message.replace(/\.$/, '') ?? null) };
}
