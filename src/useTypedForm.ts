import { useLayoutEffect, useState, useSyncExternalStore } from "react";
import {
  PayloadError,
  type FieldShapes,
  type FocusInvalidResult,
  type TypedForm,
} from "@developing-out-of-curiosity-ts/typed-form";
import { createFields } from "./createFields.js";
import { FormStore } from "./FormStore.js";
import type { FieldComponents, FieldProps, RegisterArg } from "./types.js";

export interface UseTypedForm<Payload, Shapes extends FieldShapes<Payload>> {
  /** The current form: its controls, its `result`, whether it has changed… A new one after each change. */
  readonly form: TypedForm<Payload, Shapes>;
  /**
   * The component of each field, rendered by its adapter: `<fields.email label="Email" />`. Its props are the `ui`
   * that the adapter takes.
   */
  readonly fields: FieldComponents<Payload, Shapes>;
  /**
   * For an element without a component. The props that connect it with its field: `<input {...register("email")} />`. A radio also takes its
   * option, and an item of a list its key.
   */
  register<K extends keyof Payload & string>(field: K, ...part: RegisterArg<Shapes[K]>): FieldProps<Shapes[K]["kind"]>;
  /** Changes the form: `update((form) => form.reset())`. It always receives the latest one. */
  update(change: (form: TypedForm<Payload, Shapes>) => TypedForm<Payload, Shapes>): void;
  /**
   * The `onSubmit` of a `<form noValidate>`. When the payload can't be created, it touches every field, focuses the
   * first invalid one and calls `onInvalid`.
   */
  handleSubmit(
    onValid: (payload: Payload) => void,
    onInvalid?: (error: PayloadError, focus: FocusInvalidResult<Payload>) => void,
  ): (event?: { preventDefault(): void }) => void;
}

/** Keeps a form in a component. `initialForm` is only used the first time, like in `useState`. */
export function useTypedForm<Payload, Shapes extends FieldShapes<Payload>>(
  initialForm: TypedForm<Payload, Shapes>,
): UseTypedForm<Payload, Shapes> {
  const [{ store, fields }] = useState(() => {
    const newStore = new FormStore(initialForm);
    return { store: newStore, fields: createFields(newStore as unknown as FormStore<object>) };
  });
  const form = useSyncExternalStore(store.subscribe, store.getForm, store.getForm);
  useLayoutEffect(store.sync);

  return {
    form,
    fields: fields as unknown as FieldComponents<Payload, Shapes>,
    update: store.update,
    register: (field, ...[part]) => store.propsOf(field, part) as unknown as FieldProps<Shapes[typeof field]["kind"]>,
    handleSubmit: (onValid, onInvalid) => (event) => {
      event?.preventDefault();
      const payload = store.getForm().getPayload();
      if (!(payload instanceof PayloadError)) return onValid(payload);
      store.update((current) => current.markAllTouched());
      const focus = store.getForm().focusFirstInvalid();
      onInvalid?.(payload, focus);
    },
  };
}
