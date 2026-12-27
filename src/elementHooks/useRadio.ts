import type { KeyboardEvent } from "react";
import type { CheckedTriggerProps, ElementHook, InputProps } from "./types.js";
import { useCheckedInput } from "./useCheckedInput.js";

interface RadioTriggerProps extends CheckedTriggerProps<"radio"> {
  /** The arrows choose another radio of the group, like in the native ones. */
  readonly onKeyDown: (event: KeyboardEvent) => void;
}

export interface RadioHook extends ElementHook<InputProps, RadioTriggerProps> {
  readonly checked: boolean;
  readonly select: () => void;
}

const arrows: Readonly<Record<string, 1 | -1>> = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 };

/** One radio of a group: each option calls it in its own component. */
export function useRadio(props: InputProps = {}): RadioHook {
  const { checked, act, elementProps, triggerProps } = useCheckedInput({ ...props, type: "radio" });
  const onKeyDown = (event: KeyboardEvent) => {
    const direction = arrows[event.key];
    if (direction === undefined) return;
    event.preventDefault();
    act((element) => {
      const group = groupOf(element);
      const next = group.at((group.indexOf(element) + direction) % group.length);
      next?.click();
      // Its trigger takes it.
      next?.focus();
    });
  };
  return {
    checked,
    select: () => act((element) => element.click()),
    elementProps,
    triggerProps: { ...triggerProps, role: "radio", "aria-checked": checked, onKeyDown },
  };
}

/** The radios that the person can choose in the same group. */
function groupOf(element: HTMLInputElement): readonly HTMLInputElement[] {
  const radios = (element.getRootNode() as ParentNode).querySelectorAll<HTMLInputElement>('input[type="radio"]');
  return Array.from(radios).filter(
    (radio) => radio === element || (element.name !== "" && radio.name === element.name && radio.form === element.form && !radio.matches(":disabled")),
  );
}
