import { emitChange } from "./nativeEvents.js";
import type { ElementHook, SelectProps } from "./types.js";
import { useNativeElement } from "./useNativeElement.js";

export interface SelectHook extends ElementHook<SelectProps> {
  /** The chosen option. With `multiple`, the first one. */
  readonly value: string;
  /** Every chosen option. */
  readonly values: readonly string[];
  /** Chooses one option, or several with `multiple`. Like a person, it can't choose one that is disabled or isn't there. */
  readonly setValue: (value: string | readonly string[]) => void;
  /** With `multiple`, adds the option or takes it away. */
  readonly toggle: (value: string) => void;
}

const readSelected = (element: HTMLSelectElement): readonly string[] => Array.from(element.selectedOptions, ({ value }) => value);

/** `select-one` and `select-multiple`. The `<select>` needs its `<option>` elements, although they aren't seen. */
export function useSelect(props: SelectProps = {}): SelectHook {
  const chosen = props.value ?? props.defaultValue ?? [];
  const { value: values, act, elementProps, triggerProps } = useNativeElement<"select", readonly string[]>({
    props,
    initial: Array.isArray(chosen) ? chosen : [String(chosen)],
    read: readSelected,
  });
  const choose = (next: (current: readonly string[]) => readonly string[]) =>
    act((element) => {
      const before = readSelected(element);
      const wanted = next(before);
      const options = Array.from(element.options).filter((option) => !isDisabled(option));
      if (element.multiple) options.forEach((option) => (option.selected = wanted.includes(option.value)));
      else {
        const option = options.find(({ value }) => value === wanted[0]);
        if (option) option.selected = true;
      }
      if (readSelected(element).join("\0") !== before.join("\0") || readSelected(element).length !== before.length) emitChange(element);
    });
  return {
    value: values[0] ?? "",
    values,
    setValue: (value) => choose(() => (typeof value === "string" ? [value] : value)),
    toggle: (value) => choose((current) => (current.includes(value) ? current.filter((other) => other !== value) : [...(elementProps.multiple ? current : []), value])),
    elementProps,
    triggerProps,
  };
}

function isDisabled(option: HTMLOptionElement): boolean {
  return option.disabled || (option.parentElement as HTMLOptGroupElement | null)?.disabled === true;
}
