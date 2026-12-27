// The whole core too, so an app only needs this package.
export * from "@developing-out-of-curiosity-ts/typed-form";
/** A form for `useTypedForm`. It is immutable, so define it once, outside the component. */
export { createTypedForm as defineForm } from "@developing-out-of-curiosity-ts/typed-form";
export * from "./adapters.js";
export type { DomElement, DomElements } from "@developing-out-of-curiosity-ts/typed-form/dom";
export * from "./elementHooks/index.js";
export type { ElementProps, FieldComponents, FieldProps, RegisterArg, TargetProps } from "./types.js";
export { useTypedForm, type UseTypedForm } from "./useTypedForm.js";
