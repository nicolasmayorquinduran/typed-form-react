import type { CheckedTriggerProps, ElementHook, InputProps } from "./types.js";
import { useCheckedInput } from "./useCheckedInput.js";

export interface CheckboxHook extends ElementHook<InputProps, CheckedTriggerProps<"checkbox">> {
  readonly checked: boolean;
  readonly setChecked: (checked: boolean) => void;
  readonly toggle: () => void;
}

/** For a switch, write `role="switch"` after `triggerProps`. */
export function useCheckbox(props: InputProps = {}): CheckboxHook {
  const { checked, act, elementProps, triggerProps } = useCheckedInput({ ...props, type: "checkbox" });
  return {
    checked,
    setChecked: (next) => act((element) => element.checked !== next && element.click()),
    toggle: () => act((element) => element.click()),
    elementProps,
    triggerProps: { ...triggerProps, role: "checkbox", "aria-checked": checked },
  };
}
