import type { InputProps, ValueHook } from "./types.js";
import { useValueInput } from "./useValueInput.js";

/** `text`, `search`, `password`, `email`, `url` and `tel`. */
export function useTextInput(props: InputProps = {}): ValueHook<InputProps, string> {
  const { act: _, ...hook } = useValueInput(props);
  return hook;
}
