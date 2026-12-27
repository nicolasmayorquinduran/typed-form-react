import type { DomElement } from "@developing-out-of-curiosity-ts/typed-form/dom";

// What a person does in a native element, done by code.

export function isLocked(element: DomElement): boolean {
  // `:disabled` also counts the `<fieldset disabled>` around it.
  return element.matches(":disabled") || ("readOnly" in element && element.readOnly);
}

/** The events of a native element when the person changes it. */
export function emitChange(element: DomElement): void {
  element.dispatchEvent(new Event("input", { bubbles: true }));
  element.dispatchEvent(new Event("change", { bubbles: true }));
}

/** Writes a value as if the person did. The browser corrects it, and without a change there are no events. */
export function writeValue(element: HTMLInputElement | HTMLTextAreaElement, value: string): void {
  const before = element.value;
  // React replaces `value` in each element, and ignores the events of what is written there. The prototype has the native one.
  Reflect.set(Object.getPrototypeOf(element) as object, "value", value, element);
  if (element.value !== before) emitChange(element);
}
