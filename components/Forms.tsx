"use client";

import { useActionState, useEffect, useRef } from "react";
import { useFormStatus } from "react-dom";
import type { FormState } from "@/app/actions";

type Action = (s: FormState, f: FormData) => Promise<FormState>;

function Submit({ label, primary = true }: { label: string; primary?: boolean }) {
  const { pending } = useFormStatus();
  return (
    <button className={primary ? "b p" : "b"} type="submit" disabled={pending}>
      {pending ? "Working…" : label}
    </button>
  );
}

export function ActionForm({
  action,
  submit,
  children,
  className,
  primary,
}: {
  action: Action;
  submit: string;
  children?: React.ReactNode;
  className?: string;
  primary?: boolean;
}) {
  const [state, run] = useActionState(action, undefined);
  const ref = useRef<HTMLFormElement>(null);
  // React resets forms after an action; put back what the person typed when there is an error.
  useEffect(() => {
    if (!state?.error || !state.values || !ref.current) return;
    for (const [k, v] of Object.entries(state.values)) {
      const el = ref.current.elements.namedItem(k);
      if (el instanceof HTMLInputElement || el instanceof HTMLSelectElement || el instanceof HTMLTextAreaElement) el.value = v;
    }
  }, [state]);
  return (
    <form action={run} className={className} ref={ref}>
      {children}
      <div className="row">
        <Submit label={submit} primary={primary} />
      </div>
      {state?.error && <p className="msg err" role="alert">{state.error}</p>}
      {state?.ok && <p className="msg ok" style={{ whiteSpace: "pre-wrap", overflowWrap: "anywhere" }}>{state.ok}</p>}
    </form>
  );
}
