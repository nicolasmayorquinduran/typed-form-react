import type { ComponentPropsWithoutRef, ReactNode } from "react";
import {
  type ControlAttributes,
  type ControlValueFor,
  type ElementKind,
  type FieldsetType,
  FieldsetComponentAdapter,
  type FormArrayControl,
  type FormControl,
  InputComponentAdapter,
  type InputSnapshot,
  type InputType,
  type ItemKey,
  type ItemKind,
  type KindForType,
  SelectComponentAdapter,
  type SelectSnapshot,
  type SelectType,
  type SnapshotForType,
  type TagFor,
  TextareaComponentAdapter,
  type TextareaSnapshot,
} from "@developing-out-of-curiosity-ts/typed-form";
import type { DomElement, DomElements, ElementProps, TargetProps } from "./types.js";

// ---- What `render` receives

/** `Ui` are the props that the app gives where it shows the field: `<fields.email label="Email" />`. */
interface RenderContext<Kind extends ElementKind, Props, Ui> {
  /** Goes on the element, `ref` included: `<input {...props} />`. */
  readonly props: Props;
  /** The state of the field: its value, its errors, whether it's touched… */
  readonly control: FormControl<Kind>;
  readonly ui: Ui;
  /** For a component without a native element, instead of `props`: `<DatePicker onValueChange={setValue} />`. */
  readonly setValue: (value: ControlValueFor<Kind>) => void;
  /** Goes with `setValue`, on the element that takes the focus: `<button {...target}>`. */
  readonly target: TargetProps;
}

export type InputRenderContext<Type extends InputType, Ui = NativeProps<"input">> = RenderContext<
  KindForType<Type>,
  InputElementProps,
  Ui
>;

export type TextareaRenderContext<Ui = NativeProps<"textarea">> = RenderContext<
  ElementKind.Textarea,
  ElementProps<HTMLTextAreaElement> & { readonly value: string },
  Ui
>;

export type SelectRenderContext<Type extends SelectType, Ui = NativeProps<"select">> = RenderContext<
  KindForType<Type>,
  ElementProps<HTMLSelectElement> & { readonly value: string | readonly string[] },
  Ui
>;

export interface FieldsetRenderContext<Type extends FieldsetType, Ui = FieldsetUi> {
  /** The props of one element, by the value of its option or the key of its item. */
  readonly register: (part: Type extends "radio" ? string : ItemKey) => PropsForType<Type>;
  /** A list with its `items`, except with radios, which have a single value. */
  readonly control: Type extends "radio" ? FormControl<ElementKind.RadioGroup> : FormArrayControl<Extract<KindForType<Type>, ItemKind>>;
  readonly ui: Ui;
}

/** The same for every `type`, so one adapter can serve them all. */
export type InputElementProps = ElementProps<HTMLInputElement> & { readonly value?: string; readonly checked?: boolean };

type ElementForType<Type extends FieldsetType> = DomElements[TagFor<KindForType<Type>>];

type PropsForType<Type extends FieldsetType> = Type extends SelectType
  ? SelectRenderContext<Type>["props"]
  : Type extends "textarea"
    ? TextareaRenderContext["props"]
    : InputElementProps;

/** The attributes of an element that the form doesn't decide. The rules come from the config. */
export type NativeProps<Tag extends keyof DomElements> = Omit<
  ComponentPropsWithoutRef<Tag>,
  | Exclude<keyof ControlAttributes, "multiple">
  | Exclude<keyof ElementProps<DomElement>, keyof ControlAttributes>
  | "value"
  | "defaultValue"
  | "checked"
  | "defaultChecked"
>;

export interface FieldsetOption {
  readonly value: string;
  /** Its `value` when there is none. */
  readonly label?: ReactNode;
  readonly disabled?: boolean;
}

export interface FieldsetUi {
  readonly legend?: ReactNode;
  /** One element for each option, for radios and checkboxes. Without them, one for each item of the list. */
  readonly options?: readonly FieldsetOption[];
  readonly disabled?: boolean;
}

// ---- How the elements of the page are read

const readInput = (element: HTMLInputElement): InputSnapshot => ({
  disabled: element.disabled,
  type: element.type,
  value: element.value,
  badInput: element.validity.badInput,
  checked: element.checked,
  files: [...(element.files ?? [])],
});

const readTextarea = ({ disabled, value }: HTMLTextAreaElement): TextareaSnapshot => ({ disabled, value });

const readSelect = (element: HTMLSelectElement): SelectSnapshot => ({
  disabled: element.disabled,
  multiple: element.multiple,
  options: [...element.options].map(({ value, selected, disabled }) => ({ value, selected, disabled })),
});

const readElement = (element: DomElement): InputSnapshot | TextareaSnapshot | SelectSnapshot => {
  if (element instanceof HTMLSelectElement) return readSelect(element);
  return element instanceof HTMLTextAreaElement ? readTextarea(element) : readInput(element);
};

// ---- The adapters. An app uses them as they are, or extends one and only writes `render`.

/** `<fields.email placeholder="you@work.com" />` */
export class ReactInputAdapter<Type extends InputType, Ui extends object = NativeProps<"input">> extends InputComponentAdapter<
  Type,
  HTMLInputElement,
  InputRenderContext<Type, Ui>,
  ReactNode
> {
  read(element: HTMLInputElement): InputSnapshot {
    return readInput(element);
  }
  focus(element: HTMLInputElement, options?: FocusOptions): void {
    element.focus(options);
  }
  blur(element: HTMLInputElement): void {
    element.blur();
  }
  render({ props, ui }: InputRenderContext<Type, Ui>): ReactNode {
    return <input {...ui} {...props} />;
  }
}

export class ReactTextareaAdapter<Ui extends object = NativeProps<"textarea">> extends TextareaComponentAdapter<
  HTMLTextAreaElement,
  TextareaRenderContext<Ui>,
  ReactNode
> {
  read(element: HTMLTextAreaElement): TextareaSnapshot {
    return readTextarea(element);
  }
  focus(element: HTMLTextAreaElement, options?: FocusOptions): void {
    element.focus(options);
  }
  blur(element: HTMLTextAreaElement): void {
    element.blur();
  }
  render({ props, ui }: TextareaRenderContext<Ui>): ReactNode {
    return <textarea {...ui} {...props} />;
  }
}

/** Its options are its children: `<fields.country><option>co</option></fields.country>` */
export class ReactSelectAdapter<Type extends SelectType, Ui extends object = NativeProps<"select">> extends SelectComponentAdapter<
  Type,
  HTMLSelectElement,
  SelectRenderContext<Type, Ui>,
  ReactNode
> {
  read(element: HTMLSelectElement): SelectSnapshot {
    return readSelect(element);
  }
  focus(element: HTMLSelectElement, options?: FocusOptions): void {
    element.focus(options);
  }
  blur(element: HTMLSelectElement): void {
    element.blur();
  }
  render({ props, ui }: SelectRenderContext<Type, Ui>): ReactNode {
    return <select {...ui} {...props} />;
  }
}

/**
 * Radios, checkboxes or a list of inputs: `<fields.plan legend="Plan" options={[{ value: "pro" }]} />`. A list of
 * selects or textareas needs its own `render`.
 */
export class ReactFieldsetAdapter<Type extends FieldsetType, Ui extends object = FieldsetUi> extends FieldsetComponentAdapter<
  Type,
  ElementForType<Type>,
  FieldsetRenderContext<Type, Ui>,
  ReactNode
> {
  read(element: ElementForType<Type>): SnapshotForType<Type> {
    // `ElementForType` already says which element each type has.
    return readElement(element) as SnapshotForType<Type>;
  }
  focus(element: ElementForType<Type>, options?: FocusOptions): void {
    element.focus(options);
  }
  blur(element: ElementForType<Type>): void {
    element.blur();
  }
  render(context: FieldsetRenderContext<Type, Ui>): ReactNode {
    // `Type` and `Ui` are generic here. An adapter with other ones writes its own `render`.
    const { register, control, ui } = context as unknown as FieldsetRenderContext<"text", FieldsetUi>;
    const { legend, options, disabled } = ui;
    return (
      <fieldset>
        {legend !== undefined && <legend>{legend}</legend>}
        {options
          ? options.map((option) => (
              <label key={option.value}>
                <input {...register(option.value)} disabled={disabled || option.disabled} /> {option.label ?? option.value}
              </label>
            ))
          : control.items.map(({ key }) => <input key={key} {...register(key)} disabled={disabled} />)}
      </fieldset>
    );
  }
}
