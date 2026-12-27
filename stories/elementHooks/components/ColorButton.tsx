import { useColorInput } from "../../../src/index.js";
import type { FieldProp } from "./FieldProp.js";

export function ColorButton({ field }: FieldProp) {
  const { elementProps, triggerProps, value, setValue, openPicker } = useColorInput(field);
  return (
    <>
      <input {...elementProps} />
      <button {...triggerProps} onClick={openPicker} style={{ borderLeft: `16px solid ${value}` }}>
        {value}
      </button>{" "}
      {["#dc2626", "#16a34a"].map((color) => (
        <button key={color} type="button" aria-label={color} style={{ background: color }} onClick={() => setValue(color)}>
          &nbsp;
        </button>
      ))}
    </>
  );
}
