import { TemplateList } from '../../_create/_components/template-tile';
import { useSmsDraft } from './_utils/sms-draft-context';
import { hasOwnText, switchTemplate, type SmsTemplate } from './_utils/sms-flow';
import { SMS_TEMPLATE_CHOICES } from './_utils/sms-template-choices';

/** Ny SMS, step 1 Mal: tap a template. Once the user has written something, ✓ marks the one in use. */
export default function CompanyMarketingSmsCreateRoute() {
  const { draft, update, goTo } = useSmsDraft();

  // Changing template keeps the user's text (switchTemplate), so it needs no question.
  const choose = (template: SmsTemplate) => {
    update(switchTemplate(draft, template));
    goTo('write');
  };

  return (
    <TemplateList
      choices={SMS_TEMPLATE_CHOICES}
      current={hasOwnText(draft) ? draft.template : null}
      onChoose={choose}
    />
  );
}
