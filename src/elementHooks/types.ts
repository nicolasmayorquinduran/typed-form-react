import type { ComponentPropsWithRef, FocusEvent } from "react";

/** Goes on what the person uses instead of the native element: `<button {...triggerProps} onClick={open}>`. */
export interface TriggerProps {
  readonly ref: (trigger: HTMLElement | null) => void;
  /** Without it, a button would submit the form. */
  readonly type: "button";
  readonly disabled: boolean | undefined;
  readonly "aria-invalid": ComponentPropsWithRef<"input">["aria-invalid"];
  readonly onFocus: (event: FocusEvent<HTMLElement>) => void;
  readonly onBlur: (event: FocusEvent<HTMLElement>) => void;
}

export type InputProps = ComponentPropsWithRef<"input">;
export type TextareaProps = ComponentPropsWithRef<"textarea">;
export type SelectProps = ComponentPropsWithRef<"select">;

export interface ElementHook<Props, Trigger = TriggerProps> {
  /** Goes on the native element, which isn't seen: `<input {...elementProps} />`. */
  readonly elementProps: Props;
  /** Goes on what takes the focus in its place: `<button {...triggerProps}>`. */
  readonly triggerProps: Trigger;
}

export interface ValueHook<Props, Value> extends ElementHook<Props> {
  /** What the native element has now. */
  readonly value: Value;
  readonly setValue: (value: Value) => void;
}

export interface PickerHook extends ValueHook<InputProps, string> {
  /** Opens the browser's own picker. It only can in an event of the person, like a click. */
  readonly openPicker: () => void;
}

export interface CheckedTriggerProps<Role extends "checkbox" | "radio"> extends TriggerProps {
  readonly role: Role;
  readonly "aria-checked": boolean;
}
