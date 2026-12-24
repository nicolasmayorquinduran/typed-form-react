import type { FocusEventHandler, ChangeEventHandler, RefCallback } from "react";
import type {
  CheckedKind,
  ControlAttributes,
  ElementKind,
  FieldShape,
  FilesKind,
  ItemKey,
  TagFor,
} from "@developing-out-of-curiosity-ts/object-form-model";
import type { DomElements } from "./domAdapters.js";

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

/** Everything the element of a field needs. Spread it: `<input {...register("email")} />`. */
export type FieldProps<Kind extends ElementKind> = ControlAttributes &
  ValueProps<Kind> &
  EventProps<DomElements[TagFor<Kind>]> & {
    /** `true` once the field is touched and invalid. */
    readonly "aria-invalid": true | undefined;
  };
