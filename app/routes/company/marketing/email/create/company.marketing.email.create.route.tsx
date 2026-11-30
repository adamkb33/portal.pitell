import { TemplateList } from '../../_create/_components/template-tile';
import type { EmailTemplate } from './_utils/email-blocks';
import { useEmailDraft } from './_utils/email-draft-context';
import { hasOwnText, switchTemplate } from './_utils/email-flow';
import { EMAIL_TEMPLATE_CHOICES } from './_utils/email-template-choices';

/** Ny e-post, step 1 Mal: tap a template. Once the user has written something, ✓ marks the one in use. */
export default function CompanyMarketingEmailCreateRoute() {
  const { draft, update, goTo } = useEmailDraft();

  // Changing template keeps the user's text (switchTemplate), so it needs no question.
  const choose = (template: EmailTemplate) => {
    update(switchTemplate(draft, template));
    goTo('write');
  };

  return (
    <TemplateList
      choices={EMAIL_TEMPLATE_CHOICES}
      current={hasOwnText(draft) ? draft.template : null}
      onChoose={choose}
    />
  );
}
