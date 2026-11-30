import { BadgePercent, Heart, Megaphone } from 'lucide-react';
import type { TemplateChoice } from '../../../_create/_components/template-tile';
import { EMAIL_TEMPLATES, type EmailTemplate } from './email-blocks';

/** Ny e-post's three templates in order, each with its own colour and icon. */
export const EMAIL_TEMPLATE_CHOICES: Array<TemplateChoice<EmailTemplate>> = [
  {
    key: 'announcement',
    label: EMAIL_TEMPLATES.announcement.label,
    line: 'Nyheter og endringer',
    icon: Megaphone,
    tone: 'bg-category-purple-tint text-category-purple-ink',
  },
  {
    key: 'promotion',
    label: EMAIL_TEMPLATES.promotion.label,
    line: 'Rabatt eller kampanje',
    icon: BadgePercent,
    tone: 'bg-category-orange-tint text-category-orange-ink',
  },
  {
    key: 'personal',
    label: EMAIL_TEMPLATES.personal.label,
    line: 'En hilsen til kundene',
    icon: Heart,
    tone: 'bg-category-pink-tint text-category-pink-ink',
  },
];

export const emailTemplateChoice = (template: EmailTemplate) =>
  EMAIL_TEMPLATE_CHOICES.find((choice) => choice.key === template)!;
