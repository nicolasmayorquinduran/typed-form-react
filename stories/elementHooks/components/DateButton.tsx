import { useTimeInput } from "../../../src/index.js";
import type { FieldProp } from "./FieldProp.js";

export function DateButton({ field }: FieldProp) {
  const { elementProps, triggerProps, value, openPicker } = useTimeInput(field);
  return (
    <>
      <input {...elementProps} />
      <button {...triggerProps} onClick={openPicker}>
        {value || "Choose a day"}
      </button>
    </>
  );
}
