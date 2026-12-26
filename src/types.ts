import type { ChangeEventHandler, FocusEventHandler, ReactNode, RefCallback } from "react";
import type {
  CheckedKind,
  ControlAttributes,
  ElementKind,
  FieldShape,
  FieldShapes,
  FilesKind,
  ItemKey,
  TagFor,
} from "@developing-out-of-curiosity-ts/typed-form";

export interface DomElements {
  readonly input: HTMLInputElement;
  readonly textarea: HTMLTextAreaElement;
  readonly select: HTMLSelectElement;
}

export type DomElement = DomElements[keyof DomElements];

/** What the form uses of a component without a native element. A `<button>` has it, and also a ref with `focus`. */
export interface Focusable {
  focus(options?: FocusOptions): void;
  blur?(): void;
  readonly disabled?: boolean;
}

/** Goes on the element that takes the focus, in a component without a native element. */
export interface TargetProps {
  readonly ref: (target: Focusable | null) => void;
  readonly onFocus: () => void;
  readonly onBlur: () => void;
  /** `true` once the field is touched and invalid. */
  readonly "aria-invalid": true | undefined;
}

/** What `register` takes besides the field: the item's key in a list, or the option's value in a radio group. */
export type RegisterArg<Shape extends FieldShape> = Shape["array"] extends true
  ? [key: ItemKey]
  : Shape["kind"] extends ElementKind.RadioGroup
    ? [option: string]
    : [];

/** The props that show the current value. A file input has none: the browser doesn't let anyone set its files. */
type ValueProps<Kind extends ElementKind> = Kind extends ElementKind.RadioGroup
  ? { readonly value: string; readonly checked: boolean }
  : Kind extends CheckedKind
    ? { readonly checked: boolean }
    : Kind extends FilesKind
      ? unknown
      : Kind extends ElementKind.SelectMultiple
        ? { readonly value: readonly string[] }
        : { readonly value: string };

interface EventProps<Element> {
  readonly ref: RefCallback<Element>;
  readonly onChange: ChangeEventHandler<Element>;
  readonly onFocus: FocusEventHandler<Element>;
  readonly onBlur: FocusEventHandler<Element>;
}

/** The props of any field that uses this element, whatever its kind. */
export type ElementProps<Element extends DomElement> = ControlAttributes &
  EventProps<Element> & {
    /** `true` once the field is touched and invalid. */
    readonly "aria-invalid": true | undefined;
  };

/** Everything the element of a field needs. Spread it: `<input {...register("email")} />`. */
export type FieldProps<Kind extends ElementKind> = ElementProps<DomElements[TagFor<Kind>]> & ValueProps<Kind>;

/** The props that the app gives to the component of a field, from what its adapter's `render` takes. */
type UiOf<Shape extends FieldShape> = Shape["context"] extends { readonly ui: infer Ui } ? Ui : object;

/** One component per field: `<fields.email label="Email" />`. */
export type FieldComponents<Payload, Shapes extends FieldShapes<Payload>> = {
  readonly [K in keyof Payload]-?: (ui: UiOf<Shapes[K]>) => ReactNode;
};
