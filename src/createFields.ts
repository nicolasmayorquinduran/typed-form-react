import { type ReactNode, useLayoutEffect, useSyncExternalStore } from "react";
import type { FormStore, ItemKey } from "@developing-out-of-curiosity-ts/typed-form";
import { customOf, propsOf } from "./props.js";

type FieldComponent = (ui: object) => ReactNode;

/** What the adapters of this package add to the ones of the core. */
interface Renderer {
  render(context: object): ReactNode;
}

/**
 * The component of each field, which renders its adapter. Created once per store: with a new component in each
 * render, React would mount the element again and it would lose the focus.
 */
export function createFields(store: FormStore<object>): Readonly<Record<string, FieldComponent>> {
  return Object.fromEntries(store.names.map((name) => [name, createField(store, name)]));
}

function createField(store: FormStore<object>, name: string): FieldComponent {
  const adapter = store.adapterOf(name);
  // `FieldComponents` already rejects a field whose adapter has no `render`.
  const renderer = adapter as unknown as Renderer;
  const getControl = () => store.controlOf(name);
  const register = (part?: ItemKey) => propsOf(store, name, part);

  function Field(ui: object): ReactNode {
    const control = useSyncExternalStore(store.subscribe, getControl, getControl);
    // The component with the hook doesn't always render with this one.
    useLayoutEffect(() => store.syncField(name));
    const props = adapter.tag === "fieldset" ? { register } : { props: register(), ...customOf(store, name) };
    return renderer.render({ ...props, control, ui });
  }
  Field.displayName = `Field(${name})`;
  return Field;
}
