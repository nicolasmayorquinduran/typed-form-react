import { writeValue } from "./nativeEvents.js";
import type { TextareaProps, ValueHook } from "./types.js";
import { useNativeElement } from "./useNativeElement.js";
import { readValue, textOf } from "./useValueInput.js";

export function useTextarea(props: TextareaProps = {}): ValueHook<TextareaProps, string> {
  const { act, ...hook } = useNativeElement<"textarea", string>({ props, initial: textOf(props), read: readValue });
  return { ...hook, setValue: (next) => act((element) => writeValue(element, next)) };
}
