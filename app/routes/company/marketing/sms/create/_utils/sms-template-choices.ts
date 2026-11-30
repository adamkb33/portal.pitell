import { BadgePercent, CalendarClock, Heart } from 'lucide-react';
import type { TemplateChoice } from '../../../_create/_components/template-tile';
import { SMS_TEMPLATES, type SmsTemplate } from './sms-flow';

/** Ny SMS's three templates in order. Ledige timer first: filling empty slots is what salons text customers about. */
export const SMS_TEMPLATE_CHOICES: Array<TemplateChoice<SmsTemplate>> = [
  {
    key: 'openings',
    label: SMS_TEMPLATES.openings.label,
    line: 'Fyll tomme plasser',
    icon: CalendarClock,
    tone: 'bg-category-teal-tint text-category-teal-ink',
  },
  {
    key: 'promotion',
    label: SMS_TEMPLATES.promotion.label,
    line: 'Rabatt eller kampanje',
    icon: BadgePercent,
    tone: 'bg-category-orange-tint text-category-orange-ink',
  },
  {
    key: 'personal',
    label: SMS_TEMPLATES.personal.label,
    line: 'En hilsen til kundene',
    icon: Heart,
    tone: 'bg-category-pink-tint text-category-pink-ink',
  },
];

export const smsTemplateChoice = (template: SmsTemplate) =>
  SMS_TEMPLATE_CHOICES.find((choice) => choice.key === template)!;
