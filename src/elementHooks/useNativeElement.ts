import { type ComponentPropsWithRef, type FocusEvent, type Ref, useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import type { DomElements } from "@developing-out-of-curiosity-ts/typed-form/dom";
import { isLocked } from "./nativeEvents.js";
import type { TriggerProps } from "./types.js";
import { useElementRef } from "./useElementRef.js";

interface Options<Tag extends keyof DomElements, Value> {
  readonly props: ComponentPropsWithRef<Tag>;
  /** The value of the first render, before there is an element to read. */
  readonly initial: Value;
  readonly read: (element: DomElements[Tag]) => Value;
}

/** Can't be seen, but it's in the page: with `display: none` it couldn't take the focus or open its picker. */
const hidden = {
  position: "absolute",
  width: 1,
  height: 1,
  margin: 0,
  padding: 0,
  border: 0,
  opacity: 0,
  overflow: "hidden",
} as const;

/**
 * What every element hook shares: it hides the native element, joins its focus with the one of its trigger, and reads
 * its value after each change, whoever makes it.
 */
export function useNativeElement<Tag extends keyof DomElements, Value>({ props, initial, read }: Options<Tag, Value>) {
  type Element = DomElements[Tag];
  const elementRef = useRef<Element | null>(null);
  const triggerRef = useRef<HTMLElement | null>(null);
  const isForwarding = useRef(false);
  const readRef = useRef(read);
  const [value, setValue] = useState(initial);

  const sync = useCallback(() => {
    const element = elementRef.current;
    if (element === null) return;
    const next = readRef.current(element);
    setValue((current) => (isSame(current, next) ? current : next));
  }, []);
  // Twice: before the paint, and after the form, whose own layout effect can empty a file input.
  useLayoutEffect(sync);
  useEffect(sync);

  const outerRef = props.ref as Ref<Element> | undefined;
  const ref = useElementRef(elementRef, outerRef, sync);

  /** The native element gets the focus events of its trigger, so the form knows when the field is touched. */
  const forward = (type: "focusin" | "focusout", { target, currentTarget, relatedTarget }: FocusEvent<HTMLElement>) => {
    const element = elementRef.current;
    // The native element can be inside of its trigger, and its own events arrive here too.
    if (element === null || target === (element as HTMLElement)) return;
    // The focus only moves inside of the trigger.
    if (relatedTarget !== null && relatedTarget !== element && currentTarget.contains(relatedTarget as Node)) return;
    isForwarding.current = true;
    element.dispatchEvent(new FocusEvent(type, { bubbles: true, relatedTarget }));
    isForwarding.current = false;
  };
  /** The native element only has the focus for a moment, until its trigger takes it. */
  const isPassing = () => triggerRef.current !== null && !isForwarding.current;

  const native = props as ComponentPropsWithRef<"input">;
  const elementProps = {
    ...native,
    ref,
    style: { ...native.style, ...hidden },
    tabIndex: -1,
    "aria-hidden": true,
    onFocus: (event: FocusEvent<HTMLInputElement>) => {
      if (isPassing()) triggerRef.current?.focus();
      else native.onFocus?.(event);
    },
    onBlur: (event: FocusEvent<HTMLInputElement>) => {
      if (!isPassing()) native.onBlur?.(event);
    },
  } as unknown as ComponentPropsWithRef<Tag>;

  const triggerProps: TriggerProps = {
    ref: useCallback((trigger: HTMLElement | null) => {
      triggerRef.current = trigger;
    }, []),
    type: "button",
    disabled: native.disabled,
    "aria-invalid": native["aria-invalid"],
    onFocus: (event) => forward("focusin", event),
    onBlur: (event) => forward("focusout", event),
  };

  /** Does what a person would do in the element, unless they couldn't: it isn't mounted, or it's disabled. */
  const act = (action: (element: Element) => void) => {
    const element = elementRef.current;
    if (element !== null && !isLocked(element)) action(element);
  };

  return { value, elementProps, triggerProps, act };
}

function isSame(a: unknown, b: unknown): boolean {
  if (!Array.isArray(a) || !Array.isArray(b)) return Object.is(a, b);
  return a.length === b.length && a.every((item, i) => Object.is(item, b[i]));
}
