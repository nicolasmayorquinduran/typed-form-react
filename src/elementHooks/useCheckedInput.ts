import type { InputProps } from "./types.js";
import { useNativeElement } from "./useNativeElement.js";

const readChecked = (element: HTMLInputElement): boolean => element.checked;

/** What checkboxes and radios share. */
export function useCheckedInput(props: InputProps) {
  const { value: checked, ...hook } = useNativeElement<"input", boolean>({
    props,
    initial: props.checked ?? props.defaultChecked ?? false,
    read: readChecked,
  });
  return { checked, ...hook };
}
