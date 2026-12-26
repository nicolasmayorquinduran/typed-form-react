import { type ReactNode, useLayoutEffect, useSyncExternalStore } from "react";
import type { ItemKey } from "@developing-out-of-curiosity-ts/typed-form";
import type { FormStore } from "./FormStore.js";

type FieldComponent = (ui: object) => ReactNode;

/**
 * The component of each field, which renders its adapter. Created once per store: with a new component in each
 * render, React would mount the element again and it would lose the focus.
 */
export function createFields(store: FormStore<object>): Readonly<Record<string, FieldComponent>> {
  return Object.fromEntries(store.names.map((name) => [name, createField(store, name)]));
}

function createField(store: FormStore<object>, name: string): FieldComponent {
  const adapter = store.adapterOf(name);
  const getControl = () => store.controlOf(name);
  const register = (part?: ItemKey) => store.propsOf(name, part);

  function Field(ui: object): ReactNode {
    const control = useSyncExternalStore(store.subscribe, getControl, getControl);
    // The component with the hook doesn't always render with this one.
    useLayoutEffect(() => store.syncField(name));
    const props = adapter.tag === "fieldset" ? { register } : { props: register(), ...store.customOf(name) };
    // Each adapter's context is only known outside, in `FieldComponents`.
    return adapter.render({ ...props, control, ui } as never) as ReactNode;
  }
  Field.displayName = `Field(${name})`;
  return Field;
}
