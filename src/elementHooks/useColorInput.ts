import type { InputProps, PickerHook } from "./types.js";
import { usePickerInput } from "./useValueInput.js";

/** The value is always a color, like `"#ff0000"`. */
export function useColorInput(props: InputProps = {}): PickerHook {
  return usePickerInput({ type: "color", ...props });
}
