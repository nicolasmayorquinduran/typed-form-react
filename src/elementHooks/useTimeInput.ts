import type { InputProps, PickerHook } from "./types.js";
import { usePickerInput } from "./useValueInput.js";

/** `date`, `time`, `datetime-local`, `month` and `week`. The value is the native one: `"2026-05-04"`, `"18:30"`… */
export function useTimeInput(props: InputProps = {}): PickerHook {
  return usePickerInput({ type: "date", ...props });
}
