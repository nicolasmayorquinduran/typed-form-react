import { writeValue } from "./nativeEvents.js";
import type { InputProps, PickerHook } from "./types.js";
import { useNativeElement } from "./useNativeElement.js";

export const textOf = ({ value, defaultValue }: { readonly value?: unknown; readonly defaultValue?: unknown }): string => String(value ?? defaultValue ?? "");

export const readValue = (element: HTMLInputElement | HTMLTextAreaElement): string => element.value;

/** What the inputs with a text value share. */
export function useValueInput(props: InputProps) {
  const { value, elementProps, triggerProps, act } = useNativeElement<"input", string>({ props, initial: textOf(props), read: readValue });
  const setValue = (next: string) => act((element) => writeValue(element, next));
  return { value, setValue, elementProps, triggerProps, act };
}

/** The same, for the ones that have a picker of the browser. */
export function usePickerInput(props: InputProps): PickerHook {
  const { act, ...hook } = useValueInput(props);
  const openPicker = () => act((element) => ("showPicker" in element ? element.showPicker() : (element as HTMLInputElement).click()));
  return { ...hook, openPicker };
}
