import { useState } from 'react';
import { useRouteLoaderData } from 'react-router';
import { Eye } from 'lucide-react';
import type { loader as rootLoader } from '~/routes/root.layout';
import { Button, FloatingActionBar, FormField, FullScreenSheet, Label, Switch, Textarea } from '~/ui';
import { ChosenRow, EditButton } from '../../../_create/_components/chosen-row';
import { PreviewColumns } from '../../../_create/_components/preview-columns';
import { TemplateTile } from '../../../_create/_components/template-tile';
import { EmailPreview } from '../_components/email-preview';
import { EMAIL_TEMPLATES } from '../_utils/email-blocks';
import { CAMPAIGN_LIMITS } from '../_utils/email-campaign.schema';
import { useEmailDraft } from '../_utils/email-draft-context';
import { checkDraft, normalizeLink } from '../_utils/email-flow';
import { emailTemplateChoice } from '../_utils/email-template-choices';

/**
 * Ny e-post, step 2 Skriv: the template (Endre goes back to step 1, which keeps the text), subject, heading, message and
 * an optional button. The preview stands beside the form on desktop and opens full screen on phones.
 */
export default function CompanyMarketingEmailCreateWriteRoute() {
  const company = useRouteLoaderData<typeof rootLoader>('routes/root.layout')?.companyContext;
  const { draft, update, goTo, preview } = useEmailDraft();
  const [previewOpen, setPreviewOpen] = useState(false);
  const { missing } = checkDraft(draft);
  const template = EMAIL_TEMPLATES[draft.template];

  return (
    <PreviewColumns preview={<EmailPreview {...preview} />}>
      <ChosenRow lead={<TemplateTile choice={emailTemplateChoice(draft.template)} small />} value={template.label}>
        <EditButton label="Endre mal" onClick={() => goTo('template')} />
      </ChosenRow>

      <fieldset className="grid gap-4 rounded-xl border border-border bg-background p-4 sm:p-5">
        <legend className="sr-only">E-posten</legend>
        <FormField
          label="Emne"
          placeholder={template.subject.replace('selskapet', company?.name || 'selskapet')}
          value={draft.subject}
          maxLength={CAMPAIGN_LIMITS.subject}
          onChange={(event) => update({ subject: event.target.value })}
        />
        {draft.template !== 'personal' ? (
          <FormField
            label="Overskrift"
            value={draft.heading}
            maxLength={CAMPAIGN_LIMITS.heading}
            onChange={(event) => update({ heading: event.target.value })}
          />
        ) : null}
        <div className="grid gap-2">
          <Label htmlFor="email-message">Melding</Label>
          <Textarea
            id="email-message"
            rows={6}
            placeholder={template.message}
            value={draft.message}
            maxLength={CAMPAIGN_LIMITS.paragraph}
            onChange={(event) => update({ message: event.target.value })}
            className="text-base leading-relaxed"
          />
        </div>
        <div className="flex items-center justify-between gap-3">
          <Label id="email-button-label">Knapp</Label>
          <Switch
            aria-labelledby="email-button-label"
            checked={draft.buttonEnabled}
            onCheckedChange={(checked) => update({ buttonEnabled: checked })}
          />
        </div>
        {draft.buttonEnabled ? (
          <div className="grid gap-4 md:grid-cols-2">
            <FormField
              label="Knappetekst"
              value={draft.buttonLabel}
              maxLength={CAMPAIGN_LIMITS.buttonLabel}
              onChange={(event) => update({ buttonLabel: event.target.value })}
            />
            <FormField
              label="Lenke"
              type="url"
              inputMode="url"
              placeholder="https://"
              value={draft.buttonUrl}
              maxLength={CAMPAIGN_LIMITS.buttonUrl}
              onChange={(event) => update({ buttonUrl: event.target.value })}
              onBlur={(event) => update({ buttonUrl: normalizeLink(event.target.value) })}
            />
          </div>
        ) : null}
        <FloatingActionBar message={missing}>
          <Button type="button" variant="outline" size="lg" className="lg:hidden" onClick={() => setPreviewOpen(true)}>
            <Eye aria-hidden />
            Forhåndsvis
          </Button>
          <Button
            type="button"
            size="lg"
            disabled={Boolean(missing)}
            onClick={() => goTo('send')}
            className="lg:h-10 lg:text-sm"
          >
            Velg mottakere
          </Button>
        </FloatingActionBar>
      </fieldset>

      <FullScreenSheet open={previewOpen} onOpenChange={setPreviewOpen} title="Forhåndsvisning">
        <EmailPreview {...preview} framed={false} />
      </FullScreenSheet>
    </PreviewColumns>
  );
}
