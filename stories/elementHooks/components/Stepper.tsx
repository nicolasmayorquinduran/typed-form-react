import { useNumberInput } from "../../../src/index.js";
import type { FieldProp } from "./FieldProp.js";

export function Stepper({ field }: FieldProp) {
  const { elementProps, triggerProps, value, stepUp, stepDown } = useNumberInput(field);
  return (
    <div {...triggerProps} role="group" aria-label="Tickets" tabIndex={-1}>
      <input {...elementProps} />
      <button type="button" aria-label="One less" onClick={stepDown}>
        −
      </button>{" "}
      {value ?? "no"} tickets{" "}
      <button type="button" aria-label="One more" onClick={stepUp}>
        +
      </button>
    </div>
  );
}
