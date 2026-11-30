import { Check, ChevronRight, type LucideIcon } from 'lucide-react';
import { cn } from '~/ui';

/** A template in a create flow's first step: its own colour and icon, its name and one line about what it is for. */
export type TemplateChoice<Key extends string = string> = {
  key: Key;
  label: string;
  line: string;
  icon: LucideIcon;
  tone: string;
};

export function TemplateTile({ choice, small = false }: { choice: TemplateChoice; small?: boolean }) {
  const Icon = choice.icon;
  return (
    <span
      aria-hidden
      className={cn(
        'grid shrink-0 place-items-center',
        small ? 'size-7 rounded-lg' : 'size-9 rounded-[10px]',
        choice.tone,
      )}
    >
      <Icon className={small ? 'size-4' : 'size-5'} strokeWidth={1.8} />
    </span>
  );
}

/** Step 1 Mal: tap a template. `current` (✓) marks the one in use once the user has written something. */
export function TemplateList<Key extends string>({
  choices,
  current,
  onChoose,
}: {
  choices: Array<TemplateChoice<Key>>;
  current: Key | null;
  onChoose: (key: Key) => void;
}) {
  return (
    <ul
      aria-label="Maler"
      className="max-w-140 divide-y divide-border overflow-hidden rounded-xl border border-border bg-background"
    >
      {choices.map((choice) => {
        const inUse = choice.key === current;
        return (
          <li key={choice.key}>
            <button
              type="button"
              aria-current={inUse ? 'true' : undefined}
              onClick={() => onChoose(choice.key)}
              className="flex min-h-16 w-full items-center gap-3 px-4 text-left transition-colors hover:bg-surface-variant-1 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-interactive sm:px-5"
            >
              <TemplateTile choice={choice} />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[15px] font-semibold text-text-primary">{choice.label}</span>
                <span className="block truncate text-[13px] text-text-secondary">{choice.line}</span>
              </span>
              {inUse ? (
                <Check className="size-5 shrink-0 text-interactive" aria-label="I bruk" />
              ) : (
                <ChevronRight className="size-4 shrink-0 text-text-secondary" aria-hidden />
              )}
            </button>
          </li>
        );
      })}
    </ul>
  );
}
