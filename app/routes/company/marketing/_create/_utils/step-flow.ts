import { useCallback, useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router';

/**
 * The unfinished message of a create flow (Ny e-post, Ny SMS), kept in this browser until it is sent. `read` turns what
 * is stored into a draft (anything unreadable is a fresh one); `onRestore` runs once the stored draft is back.
 */
export function useStoredDraft<Draft extends object>(
  storageKey: string,
  read: (raw: string | null) => Draft,
  onRestore?: (draft: Draft) => void,
) {
  const [draft, setDraft] = useState<Draft>(() => read(null));
  const [readyKey, setReadyKey] = useState<string | null>(null);
  const [storageError, setStorageError] = useState(false);
  const discarded = useRef(false);
  const ready = readyKey === storageKey;

  useEffect(() => {
    let raw: string | null = null;
    try {
      raw = localStorage.getItem(storageKey);
      setStorageError(false);
    } catch {
      setStorageError(true);
    }
    const restored = read(raw);
    setDraft(restored);
    setReadyKey(storageKey);
    discarded.current = false;
    onRestore?.(restored);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- runs once per company, when the flow opens.
  }, [storageKey]);

  useEffect(() => {
    if (!ready || discarded.current) return;
    try {
      localStorage.setItem(storageKey, JSON.stringify(draft));
      setStorageError(false);
    } catch {
      setStorageError(true);
    }
  }, [draft, ready, storageKey]);

  const update = useCallback((changes: Partial<Draft>) => setDraft((current) => ({ ...current, ...changes })), []);

  /** After sending: forget the unfinished message in this browser. */
  const discard = useCallback(() => {
    discarded.current = true;
    try {
      localStorage.removeItem(storageKey);
    } catch {
      /* Sending succeeded even if browser storage is unavailable. */
    }
  }, [storageKey]);

  return { draft, update, ready, storageError, discard };
}

/**
 * The steps of a create flow, one route each (decided 2026-11-22), so the browser's back goes one step. Each step
 * starts at the top with focus on its heading.
 */
export function useStepFlow<Step extends string>(
  steps: Array<{ id: Step }>,
  stepAt: (pathname: string) => Step,
  stepHref: (step: Step) => string,
) {
  const navigate = useNavigate();
  const location = useLocation();
  const step = stepAt(location.pathname);
  const index = steps.findIndex((item) => item.id === step);
  const headingRef = useRef<HTMLHeadingElement>(null);

  const shownStep = useRef(step);
  useEffect(() => {
    if (shownStep.current === step) return;
    shownStep.current = step;
    window.scrollTo({ top: 0 });
    headingRef.current?.focus({ preventScroll: true });
  }, [step]);

  // Forward is a new history entry; going back to the step we came from is a real "back", so the history never
  // loops (Skriv → Send → Endre → Skriv → back would otherwise land on Send again).
  const goTo = (next: Step) => {
    if ((location.state as { from?: Step } | null)?.from === next) navigate(-1);
    else navigate(stepHref(next), { state: { from: step } });
  };

  return { step, index, goTo, headingRef };
}
