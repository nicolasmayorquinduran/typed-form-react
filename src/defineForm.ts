import {
  TypedForm,
  type ElementKind,
  type FieldConfigOf,
  type ShapesOf,
  type Subscriptions,
  type TypedFormConfig,
} from "@developing-out-of-curiosity-ts/object-form-model";
import { domAdapters, type DomElements } from "./domAdapters.js";

/**
 * A form for `useTypedForm`. You give `Payload`; TypeScript infers the kind of every field, hence the extra `()`.
 * The form is immutable, so define it once, outside the component.
 */
export function defineForm<Payload>() {
  return <
    Kinds extends { readonly [K in keyof Payload]-?: ElementKind },
    Arrays extends { readonly [K in keyof Kinds]?: unknown },
    // The same inference as in `createTypedForm`: `kind` and `array` one by one, before the functions.
  >(config: {
    readonly fields: { readonly [K in keyof Kinds]: { readonly kind: Kinds[K] } } & {
      readonly [K in keyof Arrays]: { readonly array?: Arrays[K] };
    } & { readonly [K in keyof Payload]-?: FieldConfigOf<Payload, K, ShapesOf<Payload, Kinds, Arrays>> };
    readonly subscriptions?: Subscriptions<Payload, ShapesOf<Payload, Kinds, Arrays>>;
  }): TypedForm<Payload, DomElements, ShapesOf<Payload, Kinds, Arrays>> =>
    new TypedForm({ adapters: domAdapters, ...config } as TypedFormConfig<
      Payload,
      DomElements,
      ShapesOf<Payload, Kinds, Arrays>
    >);
}
