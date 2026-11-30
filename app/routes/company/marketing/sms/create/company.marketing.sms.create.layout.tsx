import { Outlet, data, useNavigate, useRouteLoaderData, type ShouldRevalidateFunctionArgs } from 'react-router';
import type { Route } from './+types/company.marketing.sms.create.layout';
import { CompanyUserSmsCampaignController } from '~/api/generated';
import { resolveErrorPayload } from '~/lib/api-error';
import type { FormPageHandle } from '~/lib/routing/create-action';
import type { loader as rootLoader } from '~/routes/root.layout';
import { CompanyPageTemplate, Notice, PageNotice } from '~/ui';
import { StepProgress } from '../../_create/_components/step-progress';
import { loadAudience } from '../../_create/_utils/audience.server';
import { useStepFlow, useStoredDraft } from '../../_create/_utils/step-flow';
import { parseSmsCampaignForm } from './_utils/sms-campaign.schema';
import type { SmsDraftContext } from './_utils/sms-draft-context';
import { SMS_STEPS, readDraft, startStep, stepAt, stepHref } from './_utils/sms-flow';

/**
 * Ny SMS (approved sketch 2026-11-30) in three steps like Ny e-post, one route each: Mal (the index), Skriv and Send.
 * This layout holds what they share: the SMS audience, the send action and the unfinished SMS (kept in this browser
 * until it is sent). Form page: no bottom menu; each step has its own floating bar.
 */
export const handle = { formPage: true } satisfies FormPageHandle;

export async function loader({ request }: Route.LoaderArgs) {
  // The unsubscribe link the backend adds to every SMS counts towards its length.
  const unsubscribeBaseUrl = (process.env.pitell_PORTAL_BASE_URL || new URL(request.url).origin).replace(/\/$/, '');
  return { ...(await loadAudience('SMS')), unsubscribeBaseUrl };
}

// Moving between the steps keeps the audience already loaded (it pages through every customer); sending reloads it.
export function shouldRevalidate({ formMethod, defaultShouldRevalidate }: ShouldRevalidateFunctionArgs) {
  return formMethod ? defaultShouldRevalidate : false;
}

export type SmsCampaignActionResult = { intent: 'send' | null; error: string } | { intent: 'send'; campaignId: number };

export async function action({ request }: Route.ActionArgs) {
  const formData = await request.formData();
  if (formData.get('intent') !== 'send') {
    return data<SmsCampaignActionResult>({ intent: null, error: 'Ukjent handling.' }, { status: 400 });
  }
  const parsed = parseSmsCampaignForm(formData);
  if (!parsed.success) {
    return data<SmsCampaignActionResult>({ intent: 'send', error: 'Sjekk feltene og prøv igjen.' }, { status: 400 });
  }
  try {
    const response = await CompanyUserSmsCampaignController.createSmsCampaign({ body: parsed.data });
    const campaignId = response.data?.data?.id;
    if (!campaignId) throw new Error('Kunne ikke bekrefte sendingen.');
    return data<SmsCampaignActionResult>({ intent: 'send', campaignId });
  } catch (error) {
    const { message } = resolveErrorPayload(error, 'Kunne ikke sende kampanjen.');
    return data<SmsCampaignActionResult>({ intent: 'send', error: message }, { status: 400 });
  }
}

export default function CompanyMarketingSmsCreateLayout({ loaderData }: Route.ComponentProps) {
  const company = useRouteLoaderData<typeof rootLoader>('routes/root.layout')?.companyContext;
  const navigate = useNavigate();
  const { step, index, goTo, headingRef } = useStepFlow(SMS_STEPS, stepAt, stepHref);
  // A saved SMS the user has written in opens where the writing is.
  const { draft, update, ready, storageError, discard } = useStoredDraft(
    `pitell:marketing:sms-draft:${company?.id}`,
    readDraft,
    (restored) => {
      if (stepAt(window.location.pathname) === 'template' && startStep(restored) === 'write') {
        navigate(stepHref('write'), { replace: true, preventScrollReset: true });
      }
    },
  );

  if (loaderData.error || loaderData.recipients === null)
    return (
      <CompanyPageTemplate title="Ny SMS">
        <PageNotice title="Kunne ikke hente mottakere" />
      </CompanyPageTemplate>
    );

  const context: SmsDraftContext = {
    draft,
    update,
    goTo,
    customers: loaderData.customers,
    recipients: loaderData.recipients,
    companyName: company?.name || 'Selskapet',
    unsubscribeBaseUrl: loaderData.unsubscribeBaseUrl,
    discardDraft: discard,
  };

  return (
    <CompanyPageTemplate title="Ny SMS">
      <StepProgress steps={SMS_STEPS} current={index} headingRef={headingRef} />

      {storageError ? (
        <Notice
          tone="emphasis"
          title="Utkastet kan ikke lagres i denne nettleseren"
          message="Hold siden åpen til du har sendt SMS-en."
        />
      ) : null}

      {/* Mal shows at once; Skriv and Send wait for the saved SMS, so they never flash an empty one. */}
      {ready || step === 'template' ? <Outlet context={context} /> : null}
    </CompanyPageTemplate>
  );
}
