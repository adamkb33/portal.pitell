import { useRef, useState } from 'react';
import { Eye } from 'lucide-react';
import { Button, FloatingActionBar, FormField, FullScreenSheet, Label, Textarea } from '~/ui';
import { ChosenRow, EditButton } from '../../../_create/_components/chosen-row';
import { PreviewColumns } from '../../../_create/_components/preview-columns';
import { TemplateTile } from '../../../_create/_components/template-tile';
import { MergeFieldChips } from '../_components/merge-field-chips';
import { SmsPreview } from '../_components/sms-preview';
import { CAMPAIGN_LIMITS } from '../_utils/sms-campaign.schema';
import { useSmsDraft } from '../_utils/sms-draft-context';
import { checkDraft, measureSms, smsText } from '../_utils/sms-flow';
import { smsTemplateChoice } from '../_utils/sms-template-choices';

/**
 * Ny SMS, step 2 Skriv: the template (Endre goes back to step 1, which keeps the text), the campaign's name and the
 * message, with how many SMS it is and how many characters are left. The SMS stands beside the form on desktop and
 * opens full screen on phones.
 */
export default function CompanyMarketingSmsCreateWriteRoute() {
  const { draft, update, goTo, companyName, unsubscribeBaseUrl } = useSmsDraft();
  const [previewOpen, setPreviewOpen] = useState(false);
  const fields = useRef<HTMLFieldSetElement>(null);
  const { missing } = checkDraft(draft);
  const length = measureSms(draft.body, companyName, unsubscribeBaseUrl);
  const text = smsText(draft.body, companyName);
  const template = smsTemplateChoice(draft.template);

  return (
    <PreviewColumns preview={<SmsPreview text={text} unsubscribeBaseUrl={unsubscribeBaseUrl} />}>
      <ChosenRow lead={<TemplateTile choice={template} small />} value={template.label}>
        <EditButton label="Endre mal" onClick={() => goTo('template')} />
      </ChosenRow>

      <fieldset ref={fields} className="grid gap-4 rounded-xl border border-border bg-background p-4 sm:p-5">
        <legend className="sr-only">SMS-en</legend>
        <FormField
          label="Kampanjenavn"
          value={draft.name}
          maxLength={CAMPAIGN_LIMITS.name}
          onChange={(event) => update({ name: event.target.value })}
        />
        <div className="grid gap-2">
          <div className="flex items-center justify-between gap-2">
            <Label htmlFor="sms-message">Melding</Label>
            <MergeFieldChips getTarget={() => fields.current?.querySelector('textarea') ?? null} />
          </div>
          <Textarea
            id="sms-message"
            rows={5}
            value={draft.body}
            maxLength={CAMPAIGN_LIMITS.smsBody}
            onChange={(event) => update({ body: event.target.value })}
            aria-describedby="sms-length"
            className="text-base leading-relaxed"
          />
          {/* The count includes the unsubscribe line and fills merge fields with an example customer. */}
          <p id="sms-length" className="flex justify-between gap-4 text-[13px] text-text-secondary">
            <span>{length.unicode ? 'Spesialtegn gir 70 tegn per SMS' : null}</span>
            <span className="shrink-0 tabular-nums">
              {length.units} SMS · {length.left} tegn igjen
            </span>
          </p>
        </div>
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
        <SmsPreview text={text} unsubscribeBaseUrl={unsubscribeBaseUrl} framed={false} />
      </FullScreenSheet>
    </PreviewColumns>
  );
}
