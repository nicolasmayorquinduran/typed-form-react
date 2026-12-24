import type { ReactNode } from "react";
import { PayloadError, ValidationResultEnum, type ErrorState, type ValidationsState } from "../src/index.js";

interface ShownForm {
  readonly result: ValidationResultEnum;
  readonly hasChanged: boolean;
  readonly isTouched: boolean;
  getPayload(): unknown;
}

/** What the form holds, next to it, to see how it changes. */
export function FormState({ form }: { readonly form: ShownForm }) {
  const payload = form.getPayload();
  const shown = payload instanceof PayloadError ? { reasons: payload.reasons } : { payload };
  const { result, hasChanged, isTouched } = form;
  return (
    <pre data-testid="state" style={{ background: "#f4f4f5", padding: 16, borderRadius: 8, fontSize: 12 }}>
      {JSON.stringify({ result, hasChanged, isTouched, ...shown }, null, 2)}
    </pre>
  );
}

interface FieldProps {
  readonly label: string;
  readonly control: { readonly isTouched: boolean; readonly validationState: ValidationsState<string> };
  readonly children: ReactNode;
}

/** A label, its element and, once the field is touched, its errors. */
export function Field({ label, control, children }: FieldProps) {
  const { errorsState, customErrors } = control.validationState;
  const errors = [...Object.entries(errorsState), ...Object.entries(customErrors)].filter(
    (entry): entry is [string, ErrorState] => entry[1]?.result === ValidationResultEnum.Invalid,
  );
  return (
    <div style={{ marginBottom: 4 }}>
      <label style={{ display: "grid", gap: 4 }}>
        {label}
        {children}
      </label>
      {/* Always has a line of space: if an error moved the page on blur, the click that caused it would miss its button. */}
      <div style={{ minHeight: 20 }}>
        {control.isTouched &&
          errors.map(([rule, error]) => (
            <small key={rule} role="alert" style={{ color: "#b91c1c", display: "block" }}>
              {error.message ?? rule}
            </small>
          ))}
      </div>
    </div>
  );
}

export const layout = { display: "grid", gridTemplateColumns: "320px 1fr", gap: 32, fontFamily: "system-ui" } as const;
