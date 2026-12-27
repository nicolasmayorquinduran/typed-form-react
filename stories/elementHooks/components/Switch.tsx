import { useCheckbox } from "../../../src/index.js";
import type { FieldProp } from "./FieldProp.js";

export function Switch({ field }: FieldProp) {
  const { elementProps, triggerProps, checked, toggle } = useCheckbox(field);
  return (
    <>
      <input {...elementProps} />
      <button {...triggerProps} role="switch" onClick={toggle}>
        Gift: {checked ? "on" : "off"}
      </button>
    </>
  );
}
