import { PayloadError, type ValidationResultEnum } from "../src/index.js";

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
  return <pre data-testid="state">{JSON.stringify({ result, hasChanged, isTouched, ...shown }, null, 2)}</pre>;
}
