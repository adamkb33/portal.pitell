import { describe, expect, it } from 'vitest';
import {
  SMS_TEMPLATES,
  checkDraft,
  defaultSmsDraft,
  formatSmsPrice,
  hasOwnText,
  measureSms,
  readDraft,
  smsText,
  startStep,
  stepAt,
  stepHref,
  switchTemplate,
} from './sms-flow';

const company = 'Fredrikstad Barbershop';
const unsubscribe = 'https://pitell.no';

describe('Ny SMS steps', () => {
  it('has one route per step, and anything else is the first step', () => {
    expect(stepHref('template')).toBe('/company/marketing/sms/create');
    expect(stepHref('write')).toBe('/company/marketing/sms/create/write');
    expect(stepAt('/company/marketing/sms/create/send/')).toBe('send');
    expect(stepAt('/company/marketing/sms/create/other')).toBe('template');
  });

  it('starts an untouched SMS by choosing a template, and a written one where the writing is', () => {
    expect(startStep(defaultSmsDraft('promotion'))).toBe('template');
    expect(startStep({ ...defaultSmsDraft(), body: 'Hei' })).toBe('write');
    expect(startStep({ ...defaultSmsDraft(), name: 'Fredag' })).toBe('write');
  });

  it('marks the template in use only once the user has changed its name or text', () => {
    expect(hasOwnText(defaultSmsDraft('personal'))).toBe(false);
    expect(hasOwnText({ ...defaultSmsDraft('personal'), body: 'Hei' })).toBe(true);
  });

  it("changes template without throwing the user's text away", () => {
    const fresh = switchTemplate(defaultSmsDraft('openings'), 'promotion');
    expect(fresh).toMatchObject({ template: 'promotion', name: 'Tilbud', body: SMS_TEMPLATES.promotion.body });

    const written = {
      ...defaultSmsDraft('openings'),
      name: 'Fredag',
      body: 'Hei {{givenName}}!',
      excludedUserIds: [3],
    };
    expect(switchTemplate(written, 'personal')).toEqual({ ...written, template: 'personal' });
  });

  it('opens a fresh SMS when nothing readable is stored', () => {
    expect(readDraft(null)).toEqual(defaultSmsDraft());
    expect(readDraft('{not json')).toEqual(defaultSmsDraft());
    expect(readDraft(JSON.stringify({ template: 'other' }))).toEqual(defaultSmsDraft());
    const saved = { ...defaultSmsDraft('promotion'), body: 'Hei', excludedUserIds: [4] };
    expect(readDraft(JSON.stringify(saved))).toEqual(saved);
  });

  it("says what is missing first, in the bar's words", () => {
    expect(checkDraft(defaultSmsDraft()).missing).toBeNull();
    expect(checkDraft({ ...defaultSmsDraft(), name: ' ' }).missing).toBe('Skriv inn et navn');
    expect(checkDraft({ ...defaultSmsDraft(), body: '' }).missing).toBe('Skriv en melding');
    expect(checkDraft({ ...defaultSmsDraft(), body: 'Hei {{fornavn}}' }).missing).toBe(
      'Ukjent flettefelt: {{fornavn}}',
    );
  });
});

describe('the SMS as the customer gets it', () => {
  it('fills merge fields with an example customer and the company', () => {
    expect(smsText(SMS_TEMPLATES.openings.body, company)).toBe(
      'Fredrikstad Barbershop: Hei Ola! Vi har ledige timer denne uken. Bestill på pitell.no',
    );
  });

  it('keeps every template under one SMS with the unsubscribe line', () => {
    for (const template of Object.values(SMS_TEMPLATES)) {
      expect(measureSms(template.body, company, unsubscribe).units).toBe(1);
    }
    expect(measureSms(SMS_TEMPLATES.openings.body, company, unsubscribe)).toEqual({
      units: 1,
      unicode: false,
      left: 24,
    });
  });

  it('counts the unsubscribe line, so a long message is two SMS', () => {
    expect(measureSms('a'.repeat(110), company, unsubscribe).units).toBe(2);
    expect(measureSms('a'.repeat(109), company, unsubscribe).units).toBe(1);
  });

  it('prices every unit for every customer, ex. VAT', () => {
    expect(formatSmsPrice(1, 17)).toMatch(/^20,40\s*kr$/);
    expect(formatSmsPrice(2, 17)).toMatch(/^40,80\s*kr$/);
  });
});
