import { emitChange } from "./nativeEvents.js";
import type { ElementHook, InputProps } from "./types.js";
import { useNativeElement } from "./useNativeElement.js";

export interface FileInputHook extends ElementHook<InputProps> {
  readonly files: readonly File[];
  /** Opens the browser's window to choose files. It only can in an event of the person, like a click. */
  readonly open: () => void;
  /** For files that were dropped or pasted. Without `multiple`, only the first one. */
  readonly setFiles: (files: Iterable<File>) => void;
  readonly clear: () => void;
}

const readFiles = (element: HTMLInputElement): readonly File[] => Array.from(element.files ?? []);
const noFiles: readonly File[] = [];

export function useFileInput(props: InputProps = {}): FileInputHook {
  const { value, act, ...hook } = useNativeElement<"input", readonly File[]>({ props: { ...props, type: "file" }, initial: noFiles, read: readFiles });
  const setFiles = (files: Iterable<File>) =>
    act((element) => {
      const chosen = Array.from(files).slice(0, element.multiple ? undefined : 1);
      if (chosen.length === 0 && element.files?.length === 0) return;
      // The only way to create the `FileList` that the element takes.
      const transfer = new DataTransfer();
      chosen.forEach((file) => transfer.items.add(file));
      element.files = transfer.files;
      emitChange(element);
    });
  return { ...hook, files: value, open: () => act((element) => element.click()), setFiles, clear: () => setFiles([]) };
}
