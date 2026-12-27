import type { FieldConnection, FormStore, ItemKey } from "@developing-out-of-curiosity-ts/typed-form";
import type { TargetProps } from "./types.js";

type Props = Readonly<Record<string, unknown>>;

interface Handlers {
  readonly element: Props;
  readonly target: Pick<TargetProps, "ref" | "onFocus" | "onBlur">;
}

/** Always the same ones for each element. With new ones in each render, React would attach the element again. */
const handlers = new WeakMap<FieldConnection, Handlers>();

function handlersOf(connection: FieldConnection): Handlers {
  const existing = handlers.get(connection);
  if (existing) return existing;
  const { attach, attachTarget, detach, changed, focused, blurred } = connection;
  const events = { onFocus: () => focused(), onBlur: () => blurred() };
  const created: Handlers = {
    element: {
      ...events,
      ref: (element: unknown) => (element === null ? detach() : attach(element)),
      onChange: ({ currentTarget }: { readonly currentTarget: unknown }) => changed(currentTarget),
    },
    target: { ...events, ref: (target) => (target === null ? detach() : attachTarget(target)) },
  };
  handlers.set(connection, created);
  return created;
}

/** The props of an element. */
export function propsOf(store: FormStore<object>, field: string, part?: ItemKey): Props {
  const connection = store.connect(field, part);
  const { attributes, view, isInvalid } = connection;
  return { ...attributes, ...view, ...handlersOf(connection).element, "aria-invalid": isInvalid || undefined };
}

/** What a component without a native element uses instead of `propsOf`. */
export function customOf(store: FormStore<object>, field: string) {
  const connection = store.connect(field);
  const target: TargetProps = { ...handlersOf(connection).target, "aria-invalid": connection.isInvalid || undefined };
  return { setValue: connection.setValue, target };
}
