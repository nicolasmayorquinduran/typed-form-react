import { ElementAdapter, type ElementHandle, type FrameworkAdapters } from "@developing-out-of-curiosity-ts/object-form-model";

export interface DomElements {
  readonly input: HTMLInputElement;
  readonly textarea: HTMLTextAreaElement;
  readonly select: HTMLSelectElement;
}

export type DomElement = DomElements[keyof DomElements];

const handleOf = (element: HTMLElement): ElementHandle => ({
  focus: (options) => element.focus(options),
  blur: () => element.blur(),
});

/** How the library reads the elements of the page. */
export const domAdapters: FrameworkAdapters<DomElements> = {
  input: (element) =>
    new ElementAdapter(
      {
        disabled: element.disabled,
        type: element.type,
        value: element.value,
        badInput: element.validity.badInput,
        checked: element.checked,
        files: [...(element.files ?? [])],
      },
      handleOf(element),
    ),
  textarea: (element) => new ElementAdapter({ disabled: element.disabled, value: element.value }, handleOf(element)),
  select: (element) =>
    new ElementAdapter(
      {
        disabled: element.disabled,
        multiple: element.multiple,
        options: [...element.options].map(({ value, selected, disabled }) => ({ value, selected, disabled })),
      },
      handleOf(element),
    ),
};
