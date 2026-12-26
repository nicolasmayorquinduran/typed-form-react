import { ElementKind, type FormControl } from "@developing-out-of-curiosity-ts/typed-form";
import type { DomElement, Focusable } from "./types.js";

/**
 * What stands for a component without a native element. The adapters read it like any other element: its value is
 * the one of the control, and its focus and `disabled` are the ones of the element that has `target`.
 */
export class CustomTarget {
  constructor(private readonly target: Focusable) {}

  get disabled(): boolean {
    return this.target.disabled === true;
  }

  /** The native element that would have the value of `control`, with only what the adapters use of it. */
  toElement(control: FormControl<ElementKind>): DomElement {
    const { kind, controlValue, data } = control;
    // Every value is an option: the component decides which ones can be chosen.
    const selected = [controlValue].flat().filter((value) => value !== "");
    const element = {
      type: kind.slice(kind.indexOf(":") + 1),
      disabled: this.disabled,
      value: "value" in data ? data.value : "",
      validity: { badInput: false },
      checked: "checked" in data && data.checked,
      files: "files" in data ? data.files : [],
      multiple: kind === ElementKind.SelectMultiple,
      options: selected.map((value) => ({ value, selected: true, disabled: false })),
      focus: (options?: FocusOptions) => this.target.focus(options),
      blur: () => this.target.blur?.(),
    };
    return element as unknown as DomElement;
  }
}
