import { writeValue } from "./nativeEvents.js";
import type { InputProps, ValueHook } from "./types.js";
import { useValueInput } from "./useValueInput.js";

export interface NumberInputHook extends ValueHook<InputProps, number | null> {
  /** Like the arrows of the native element: they follow its `step`, `min` and `max`. */
  readonly stepUp: () => void;
  readonly stepDown: () => void;
}

/** `number` and `range`. The value of an empty one is `null`. */
export function useNumberInput(props: InputProps = {}): NumberInputHook {
  const { value, act, elementProps, triggerProps } = useValueInput({ type: "number", ...props });
  const step = (direction: 1 | -1) => () => act((element) => writeValue(element, stepped(element, direction)));
  return {
    value: value === "" ? null : Number(value),
    setValue: (next) => act((element) => writeValue(element, next === null ? "" : String(next))),
    stepUp: step(1),
    stepDown: step(-1),
    elementProps,
    triggerProps,
  };
}

/** The value after one step. The browser calculates it in a copy, because in the element React wouldn't see the change. */
function stepped(element: HTMLInputElement, direction: 1 | -1): string {
  const copy = element.cloneNode() as HTMLInputElement;
  copy.value = element.value;
  // The browser can't do steps of "any". Its arrows add 1.
  if (copy.step === "any") {
    const next = (Number(copy.value) || 0) + direction;
    const min = copy.min === "" ? -Infinity : Number(copy.min);
    const max = copy.max === "" ? Infinity : Number(copy.max);
    return String(Math.min(Math.max(next, min), max));
  }
  if (direction === 1) copy.stepUp();
  else copy.stepDown();
  return copy.value;
}
