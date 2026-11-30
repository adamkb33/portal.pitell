import type { Ref } from 'react';
import { cn } from '~/ui';

/**
 * The progress line of a create flow ("2 av 3", like Ny time) and the step's name for screen readers. The heading takes
 * focus when the step changes, so a screen reader hears where it is.
 */
export function StepProgress({
  steps,
  current,
  headingRef,
}: {
  steps: Array<{ label: string }>;
  current: number;
  headingRef: Ref<HTMLHeadingElement>;
}) {
  return (
    <>
      <div className="flex items-center gap-3">
        <ol aria-label="Steg" className="grid max-w-sm flex-1 grid-cols-3 gap-1">
          {steps.map((step, index) => (
            <li
              key={step.label}
              aria-current={index === current ? 'step' : undefined}
              className={cn('h-1 rounded-full', index <= current ? 'bg-interactive' : 'bg-border')}
            >
              <span className="sr-only">{step.label}</span>
            </li>
          ))}
        </ol>
        <span className="shrink-0 text-sm text-text-secondary">
          {current + 1} av {steps.length}
        </span>
      </div>
      <h2 ref={headingRef} tabIndex={-1} className="sr-only">
        {steps[current].label}
      </h2>
    </>
  );
}
