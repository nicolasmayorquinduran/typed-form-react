import { useTimeInput } from "../../../src/index.js";
import { Calendar } from "./Calendar.js";
import type { FieldProp } from "./FieldProp.js";
import { Popup } from "./Popup.js";

export function DatePicker({ field }: FieldProp) {
  const { elementProps, triggerProps, value, setValue } = useTimeInput(field);
  return (
    <Popup label="Day" triggerProps={triggerProps} element={<input {...elementProps} />} button={value || "Choose a day"}>
      {(close) => (
        <Calendar
          selected={value}
          min={elementProps.min?.toString()}
          max={elementProps.max?.toString()}
          onSelect={(day) => {
            setValue(day);
            close();
          }}
        />
      )}
    </Popup>
  );
}
