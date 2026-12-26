import {
  type FieldsetRenderContext,
  type InputRenderContext,
  type InputType,
  type ItemKey,
  type NativeProps,
  ReactFieldsetAdapter,
  ReactInputAdapter,
} from "../src/index.js";

// The components of an app: each adapter only writes its `render`.

type LabelUi = NativeProps<"input"> & { readonly label: string };

/** An input of any type, with its label. */
export class LabeledInput<Type extends InputType> extends ReactInputAdapter<Type, LabelUi> {
  override render({ props, ui: { label, ...native } }: InputRenderContext<Type, LabelUi>) {
    return (
      <label>
        {label}
        <input {...native} {...props} />
      </label>
    );
  }
}

/** An adapter with its type already decided. */
export class EmailInput extends LabeledInput<"email"> {
  constructor() {
    super({ type: "email" });
  }
}

interface EmailListUi {
  readonly onRemove: (key: ItemKey) => void;
}

/** A list whose items the app adds and removes. */
export class EmailList extends ReactFieldsetAdapter<"email", EmailListUi> {
  constructor() {
    super({ type: "email" });
  }

  override render({ register, control, ui }: FieldsetRenderContext<"email", EmailListUi>) {
    return control.items.map(({ key }) => (
      <div key={key}>
        <input aria-label={`Email ${key}`} {...register(key)} />{" "}
        <button type="button" onClick={() => ui.onRemove(key)}>
          Remove {key}
        </button>
      </div>
    ));
  }
}
