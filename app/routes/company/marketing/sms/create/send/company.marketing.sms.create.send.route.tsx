import { useEffect, useState } from 'react';
import { useFetcher, useNavigate } from 'react-router';
import { Eye, MessageSquare, Send } from 'lucide-react';
import { Button, ConfirmDialog, FloatingActionBar, FullScreenSheet, Notice } from '~/ui';
import { getCampaignDetailHref, pluralize } from '../../../_utils/campaigns';
import { ChosenRow, EditButton } from '../../../_create/_components/chosen-row';
import { PreviewColumns } from '../../../_create/_components/preview-columns';
import { RecipientsCard } from '../../../_create/_components/recipients-card';
import type { SmsCampaignActionResult } from '../company.marketing.sms.create.layout';
import { SmsPreview } from '../_components/sms-preview';
import { useSmsDraft } from '../_utils/sms-draft-context';
import { checkDraft, formatSmsPrice, measureSms, smsText, stepHref } from '../_utils/sms-flow';

/**
 * Ny SMS, step 3 Send (approved sketch 2026-11-30): who gets it (everyone who said yes, "Ikke send til" leaves someone
 * out), what it costs, the SMS beside it on desktop ("Forhåndsvis" on phones), and "Send til n kunder" behind a
 * confirmation that repeats the price.
 */
export default function CompanyMarketingSmsCreateSendRoute() {
  const { draft, update, goTo, customers, recipients, companyName, unsubscribeBaseUrl, discardDraft } = useSmsDraft();
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [previewOpen, setPreviewOpen] = useState(false);
  const sendFetcher = useFetcher<SmsCampaignActionResult>();
  const navigate = useNavigate();
  const { missing } = checkDraft(draft);
  const result = sendFetcher.data;
  const campaignId = result && 'campaignId' in result ? result.campaignId : null;
  const sendError = result && 'error' in result ? result.error : null;
  const sending = sendFetcher.state !== 'idle' || campaignId !== null;

  const excluded = new Set(draft.excludedUserIds);
  const excludedCount = customers
    .filter((customer) => excluded.has(customer.userId))
    .reduce((sum, customer) => sum + customer.channels.filter((item) => item.channel === 'SMS').length, 0);
  const count = Math.max(0, recipients - excludedCount);
  // Nobody to choose from is not the same as nobody chosen.
  const nobody = customers.length === 0;
  const text = smsText(draft.body, companyName);
  const { units } = measureSms(draft.body, companyName, unsubscribeBaseUrl);
  const price = formatSmsPrice(units, count);

  // Send needs a finished SMS (a reload or an old link can land here without one).
  useEffect(() => {
    if (missing) navigate(stepHref('write'), { replace: true });
  }, [missing, navigate]);

  useEffect(() => {
    if (campaignId === null) return;
    discardDraft();
    navigate(getCampaignDetailHref(campaignId), { replace: true });
  }, [campaignId, discardDraft, navigate]);

  const send = () => {
    setConfirmOpen(false);
    sendFetcher.submit(
      {
        intent: 'send',
        name: draft.name,
        body: draft.body,
        excludedUserIds: JSON.stringify(draft.excludedUserIds),
      },
      { method: 'post', action: stepHref('template') },
    );
  };

  const editSms = <EditButton label="Endre SMS-en" onClick={() => goTo('write')} disabled={sending} />;

  return (
    <PreviewColumns preview={<SmsPreview text={text} unsubscribeBaseUrl={unsubscribeBaseUrl} action={editSms} />}>
      {sendError ? <Notice tone="emphasis" title="Kunne ikke sende SMS-en" message={sendError} /> : null}
      {/* Phones: the SMS as one row; on desktop the preview stands beside the list. */}
      <div className="lg:hidden">
        <ChosenRow
          label="SMS-en"
          lead={
            <span
              aria-hidden
              className="grid size-7 shrink-0 place-items-center rounded-lg bg-category-plum-tint text-category-plum-ink"
            >
              <MessageSquare className="size-4" />
            </span>
          }
          value={text}
        >
          {editSms}
        </ChosenRow>
      </div>
      {nobody ? null : (
        <RecipientsCard
          channel="SMS"
          customers={customers}
          total={recipients}
          excludedUserIds={draft.excludedUserIds}
          onChange={(excludedUserIds) => update({ excludedUserIds })}
          disabled={sending}
        />
      )}
      {count > 0 ? (
        <section
          aria-label="Pris"
          className="flex min-h-14 items-center gap-3 rounded-xl border border-border bg-background px-4 py-2"
        >
          <span className="min-w-0 flex-1">
            <span className="block text-xs text-text-secondary">Pris</span>
            <span className="block text-[15px] font-semibold text-text-primary tabular-nums">ca. {price}</span>
          </span>
          <span className="shrink-0 text-[13px] text-text-secondary tabular-nums">{count * units} SMS · eks. mva.</span>
        </section>
      ) : null}
      <FloatingActionBar
        message={nobody ? 'Ingen har sagt ja til SMS ennå' : count === 0 ? 'Velg minst én mottaker' : null}
        className="lg:mt-0 lg:border-t-0 lg:pt-0"
      >
        {/* One child, so Send gets the width "Send til 27 kunder" needs on a phone and the preview a square button. */}
        <div className="flex gap-2">
          <Button
            type="button"
            variant="outline"
            size="lg"
            aria-label="Forhåndsvis"
            className="w-12 shrink-0 px-0 lg:hidden"
            onClick={() => setPreviewOpen(true)}
          >
            <Eye aria-hidden />
          </Button>
          <Button
            type="button"
            size="lg"
            loading={sending}
            disabled={count === 0 || Boolean(missing)}
            onClick={() => setConfirmOpen(true)}
            className="flex-1 lg:h-10 lg:text-sm"
          >
            <Send aria-hidden />
            Send til {pluralize(count, 'kunde', 'kunder')}
          </Button>
        </div>
      </FloatingActionBar>

      <FullScreenSheet open={previewOpen} onOpenChange={setPreviewOpen} title="Forhåndsvisning">
        <SmsPreview text={text} unsubscribeBaseUrl={unsubscribeBaseUrl} framed={false} />
      </FullScreenSheet>
      <ConfirmDialog
        open={confirmOpen}
        onOpenChange={setConfirmOpen}
        title={`Send «${draft.name.trim()}» til ${pluralize(count, 'kunde', 'kunder')}?`}
        description={`Ca. ${price} eks. mva. Dette kan ikke angres.`}
        cancelAction={
          <Button type="button" variant="outline">
            Tilbake
          </Button>
        }
        confirmAction={
          <Button type="button" disabled={sending} onClick={send}>
            Send nå
          </Button>
        }
      />
    </PreviewColumns>
  );
}
