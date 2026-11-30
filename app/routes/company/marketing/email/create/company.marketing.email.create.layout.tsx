import { useEffect } from 'react';
import {
  Outlet,
  data,
  useFetcher,
  useNavigate,
  useRouteLoaderData,
  type ShouldRevalidateFunctionArgs,
} from 'react-router';
import type { Route } from './+types/company.marketing.email.create.layout';
import { CompanyUserEmailCampaignController } from '~/api/generated';
import { resolveErrorPayload } from '~/lib/api-error';
import type { FormPageHandle } from '~/lib/routing/create-action';
import type { loader as rootLoader } from '~/routes/root.layout';
import { CompanyPageTemplate, Notice, PageNotice } from '~/ui';
import { StepProgress } from '../../_create/_components/step-progress';
import { loadAudience } from '../../_create/_utils/audience.server';
import { useStepFlow, useStoredDraft } from '../../_create/_utils/step-flow';
import { draftEmailBlocks } from './_utils/email-blocks';
import { parseEmailCampaignForm, parseEmailPreviewForm } from './_utils/email-campaign.schema';
import type { EmailDraftContext } from './_utils/email-draft-context';
import { EMAIL_STEPS, previewBlocks, readDraft, startStep, stepAt, stepHref } from './_utils/email-flow';

/**
 * Ny e-post (approved sketch 2026-11-19) in three steps, one route each: Mal (the index), Skriv and Send. This layout
 * holds what they share: the e-post audience, the e-post endpoints, the unfinished e-mail (kept in this browser until
 * it is sent) and its preview. Form page: no bottom menu; each step has its own floating bar.
 */
export const handle = { formPage: true } satisfies FormPageHandle;

const PREVIEW_DELAY_MS = 600;

export const loader = () => loadAudience('EMAIL');

// Moving between the steps keeps the audience already loaded (it pages through every customer); sending reloads it.
export function shouldRevalidate({ formMethod, defaultShouldRevalidate }: ShouldRevalidateFunctionArgs) {
  return formMethod ? defaultShouldRevalidate : false;
}

export type EmailCampaignActionResult =
  | { intent: 'preview'; previewHtml: string | null; signature?: string }
  | { intent: 'send' | null; error: string }
  | { intent: 'send'; campaignId: number };

export async function action({ request }: Route.ActionArgs) {
  const formData = await request.formData();
  const intent = formData.get('intent');

  if (intent === 'preview') {
    const parsed = parseEmailPreviewForm(formData);
    if (!parsed.success) {
      return data<EmailCampaignActionResult>({ intent: 'preview', previewHtml: null }, { status: 400 });
    }
    try {
      const response = await CompanyUserEmailCampaignController.previewEmailCampaign({ body: parsed.data });
      return data<EmailCampaignActionResult>({
        intent: 'preview',
        previewHtml: response.data?.data?.html ?? null,
        signature: String(formData.get('signature') ?? ''),
      });
    } catch (error) {
      resolveErrorPayload(error, 'Kunne ikke lage forhåndsvisning');
      return data<EmailCampaignActionResult>({ intent: 'preview', previewHtml: null }, { status: 400 });
    }
  }

  if (intent === 'send') {
    const parsed = parseEmailCampaignForm(formData);
    if (!parsed.success) {
      return data<EmailCampaignActionResult>(
        { intent: 'send', error: 'Sjekk feltene og prøv igjen.' },
        { status: 400 },
      );
    }
    try {
      const response = await CompanyUserEmailCampaignController.createEmailCampaign({ body: parsed.data });
      const campaignId = response.data?.data?.id;
      if (!campaignId) throw new Error('Kunne ikke bekrefte sendingen.');
      return data<EmailCampaignActionResult>({ intent: 'send', campaignId });
    } catch (error) {
      const { message } = resolveErrorPayload(error, 'Kunne ikke sende kampanjen.');
      return data<EmailCampaignActionResult>({ intent: 'send', error: message }, { status: 400 });
    }
  }

  return data<EmailCampaignActionResult>({ intent: null, error: 'Ukjent handling.' }, { status: 400 });
}

export default function CompanyMarketingEmailCreateLayout({ loaderData }: Route.ComponentProps) {
  const company = useRouteLoaderData<typeof rootLoader>('routes/root.layout')?.companyContext;
  const navigate = useNavigate();
  const { step, index, goTo, headingRef } = useStepFlow(EMAIL_STEPS, stepAt, stepHref);
  // A saved draft opens where the writing is.
  const { draft, update, ready, storageError, discard } = useStoredDraft(
    `pitell:marketing:email-draft:${company?.id}`,
    readDraft,
    (restored) => {
      if (stepAt(window.location.pathname) === 'template' && startStep(restored) === 'write') {
        navigate(stepHref('write'), { replace: true, preventScrollReset: true });
      }
    },
  );
  const previewFetcher = useFetcher<EmailCampaignActionResult>();

  // The preview leaves out what isn't finished yet (an unfinished button), instead of hiding the whole e-mail.
  const shownBlocks = previewBlocks(draftEmailBlocks(draft));
  const signature = JSON.stringify({ subject: draft.subject, blocks: shownBlocks });
  const previewResult = previewFetcher.data;
  const previewHtml =
    previewResult?.intent === 'preview' && previewResult.signature === signature ? previewResult.previewHtml : null;

  // The backend renders the preview, a moment after the last change.
  useEffect(() => {
    const timer = setTimeout(() => {
      if (!draft.subject.trim() || shownBlocks.length === 0) return;
      previewFetcher.submit(
        { intent: 'preview', subject: draft.subject, blocks: JSON.stringify(shownBlocks), signature },
        { method: 'post', action: stepHref('template'), defaultShouldRevalidate: false },
      );
    }, PREVIEW_DELAY_MS);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- signature contains every preview input.
  }, [signature]);

  if (loaderData.error || loaderData.recipients === null)
    return (
      <CompanyPageTemplate title="Ny e-post">
        <PageNotice title="Kunne ikke hente mottakere" />
      </CompanyPageTemplate>
    );

  const context: EmailDraftContext = {
    draft,
    update,
    goTo,
    preview: { subject: draft.subject, html: previewHtml, pending: previewFetcher.state !== 'idle' },
    customers: loaderData.customers,
    recipients: loaderData.recipients,
    discardDraft: discard,
  };

  return (
    <CompanyPageTemplate title="Ny e-post">
      <StepProgress steps={EMAIL_STEPS} current={index} headingRef={headingRef} />

      {storageError ? (
        <Notice
          tone="emphasis"
          title="Utkastet kan ikke lagres i denne nettleseren"
          message="Hold siden åpen til du har sendt e-posten."
        />
      ) : null}

      {/* Mal shows at once; Skriv and Send wait for the saved e-mail, so they never flash an empty one. */}
      {ready || step === 'template' ? <Outlet context={context} /> : null}
    </CompanyPageTemplate>
  );
}
