import { StrictMode, useImperativeHandle, useState } from "react";
import { act, cleanup, render, screen } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  defineForm,
  type InputRenderContext,
  type InputType,
  ReactInputAdapter,
  ReactSelectAdapter,
  type SelectRenderContext,
  type TargetProps,
  useTypedForm,
  ValidationResultEnum,
} from "./index.js";

// Components of a design system without a native element: they only say `onValueChange(value)`.

afterEach(cleanup);

interface Ui {
  readonly label: string;
  readonly disabled?: boolean;
}

/** Buttons that set the values of `choices`. The first one takes the focus. */
class Choice extends ReactSelectAdapter<"select-one", Ui & { readonly choices: readonly string[] }> {
  constructor() {
    super({ type: "select-one" });
  }
  override render({ control, setValue, target, ui }: SelectRenderContext<"select-one", Ui & { readonly choices: readonly string[] }>) {
    return (
      <div>
        <button type="button" aria-label={ui.label} disabled={ui.disabled} {...target}>
          {control.controlValue || "Nothing"}
        </button>
        {ui.choices.map((choice) => (
          <i key={choice} onClick={() => setValue(choice)}>
            {choice}
          </i>
        ))}
      </div>
    );
  }
}

class Tags extends ReactSelectAdapter<"select-multiple", Ui> {
  constructor() {
    super({ type: "select-multiple" });
  }
  override render({ control, setValue, target, ui }: SelectRenderContext<"select-multiple", Ui>) {
    return (
      <button type="button" aria-label={ui.label} {...target} onClick={() => setValue([...control.controlValue, `tag${control.controlValue.length}`])}>
        {control.controlValue.join()}
      </button>
    );
  }
}

class Switch extends ReactInputAdapter<"checkbox", Ui> {
  constructor() {
    super({ type: "checkbox" });
  }
  override render({ control, setValue, target, ui }: InputRenderContext<"checkbox", Ui>) {
    return (
      <button type="button" role="switch" aria-label={ui.label} aria-checked={control.controlValue} {...target} onClick={() => setValue(!control.controlValue)} />
    );
  }
}

/** Its ref is an object with `focus`, as some libraries do. */
function Picker({ focusRef, onPick }: { readonly focusRef: TargetProps["ref"]; readonly onPick: () => void }) {
  useImperativeHandle(focusRef, () => ({ focus: focusPicker }), []);
  return <i onClick={onPick}>pick</i>;
}
const focusPicker = vi.fn();

class Preset<Type extends InputType> extends ReactInputAdapter<Type, { readonly pick: InputValue<Type> }> {
  override render({ setValue, target, ui }: InputRenderContext<Type, { readonly pick: InputValue<Type> }>) {
    return <Picker focusRef={target.ref} onPick={() => setValue(ui.pick)} />;
  }
}
type InputValue<Type extends InputType> = Parameters<InputRenderContext<Type>["setValue"]>[0];

interface Order {
  country: string;
  tags: string[];
  gift: boolean;
}

const orderForm = defineForm<Order>()({
  fields: {
    country: {
      Adapter: new Choice(),
      toPayload: ({ controlValue }) => controlValue,
      rules: { required: { parameter: true, message: "Choose a country" } },
    },
    tags: { Adapter: new Tags(), toPayload: ({ controlValue }) => [...controlValue] },
    gift: { Adapter: new Switch(), toPayload: ({ controlValue }) => controlValue },
  },
});

const useOrder = (initial: typeof orderForm) => useTypedForm(initial);
let hook: ReturnType<typeof useOrder>;

function OrderForm({ initial = orderForm, isDisabled, onSave = () => {} }: {
  readonly initial?: typeof orderForm;
  readonly isDisabled?: boolean;
  readonly onSave?: (order: Order) => void;
}) {
  hook = useOrder(initial);
  const { fields, handleSubmit } = hook;
  return (
    <form noValidate onSubmit={handleSubmit(onSave)}>
      <fields.country label="Country" choices={["co", "es"]} disabled={isDisabled} />
      <fields.tags label="Tags" />
      <fields.gift label="Gift" />
      <button>Save</button>
    </form>
  );
}

const byLabel = (label: string) => screen.getByLabelText(label);

describe.each([
  { name: "normal", wrapper: undefined },
  { name: "StrictMode", wrapper: StrictMode },
])("a component without a native element ($name)", ({ wrapper }) => {
  it("sets the value of its field, with the type of its kind", async () => {
    const onSave = vi.fn<(order: Order) => void>();
    render(<OrderForm onSave={onSave} />, { wrapper });
    expect(hook.form.hasChanged).toBe(false);
    await userEvent.click(screen.getByText("es"));
    await userEvent.click(screen.getByText("co"));
    await userEvent.click(byLabel("Tags"));
    await userEvent.click(byLabel("Tags"));
    await userEvent.click(byLabel("Gift"));
    expect(byLabel("Country").textContent).toBe("co");
    expect(hook.form.controls.country.validationState.result).toBe(ValidationResultEnum.Valid);
    await userEvent.click(screen.getByText("Save"));
    expect(onSave).toHaveBeenCalledExactlyOnceWith({ country: "co", tags: ["tag0", "tag1"], gift: true });
  });

  it("takes the focus when it's the first invalid one, and knows that it is", async () => {
    render(<OrderForm />, { wrapper });
    await userEvent.click(screen.getByText("Save"));
    expect(document.activeElement).toBe(byLabel("Country"));
    expect(byLabel("Country").getAttribute("aria-invalid")).toBe("true");
    expect(hook.form.controls.country.isFocused).toBe(true);
    await userEvent.tab();
    expect(hook.form.controls.country).toMatchObject({ isFocused: false, isTouched: true });
  });

  it("is not validated while it's disabled", () => {
    const { rerender } = render(<OrderForm />, { wrapper });
    rerender(<OrderForm isDisabled />);
    expect(hook.form.controls.country.validationState.result).toBe(ValidationResultEnum.NotApplicable);
    rerender(<OrderForm />);
    expect(hook.form.controls.country.validationState.result).toBe(ValidationResultEnum.Invalid);
  });

  it("shows the values that the app sets, and reset goes back to the initial ones", async () => {
    const saved = orderForm.patchControlValue({ country: "co", tags: ["a"], gift: true });
    render(<OrderForm initial={saved} />, { wrapper });
    expect(hook.form.hasChanged).toBe(false);
    expect(hook.form.result).toBe(ValidationResultEnum.Valid);
    await userEvent.click(screen.getByText("es"));
    await userEvent.click(byLabel("Gift"));
    expect(hook.form.hasChanged).toBe(true);

    act(() => hook.update((form) => form.setControlValue({ country: "pe" })));
    expect(byLabel("Country").textContent).toBe("pe");
    expect(hook.form.controls.country.validationState.result).toBe(ValidationResultEnum.Valid);

    act(() => hook.update((form) => form.reset()));
    expect(hook.form.controls).toMatchObject({ country: { controlValue: "co" }, gift: { controlValue: true } });
    expect(hook.form.hasChanged).toBe(false);
  });

  it("keeps its value while it's hidden", async () => {
    function Toggle() {
      const [isShown, setIsShown] = useState(true);
      hook = useOrder(orderForm);
      return (
        <>
          {isShown && <hook.fields.country label="Country" choices={["co"]} />}
          <button onClick={() => setIsShown(!isShown)}>Toggle</button>
        </>
      );
    }
    render(<Toggle />, { wrapper });
    await userEvent.click(screen.getByText("co"));
    await userEvent.click(screen.getByText("Toggle"));
    expect(hook.form.controls.country.controlValue).toBe("co");
    expect(hook.form.focusField("country")).toBe(false);
    await userEvent.click(screen.getByText("Toggle"));
    expect(byLabel("Country").textContent).toBe("co");
  });
});

it("works with numbers, dates and files, and with a ref that only has `focus`", async () => {
  const photo = new File(["a"], "photo.png");
  const form = defineForm<{ rating: number; day: string; photos: File[] }>()({
    fields: {
      rating: { Adapter: new Preset({ type: "number" }), toPayload: ({ controlValue }) => controlValue },
      day: { Adapter: new Preset({ type: "date" }), toPayload: ({ controlValue }) => controlValue, rules: { min: { parameter: "2026-01-01" } } },
      photos: { Adapter: new Preset({ type: "file" }), toPayload: ({ controlValue }) => [...controlValue] },
    },
  });
  let result: unknown;
  let focus = (): boolean => false;
  function Presets() {
    const { fields, form: current } = useTypedForm(form);
    result = current.getPayload();
    focus = () => current.focusField("rating");
    return [<fields.rating key="1" pick={4.5} />, <fields.day key="2" pick="2026-05-04" />, <fields.photos key="3" pick={[photo]} />];
  }
  render(<Presets />);
  for (const pick of screen.getAllByText("pick")) await userEvent.click(pick);
  expect(result).toEqual({ rating: 4.5, day: "2026-05-04", photos: [photo] });
  expect(focus()).toBe(true);
  expect(focusPicker).toHaveBeenCalledOnce();
});

it("a value that a subscription sets is not lost when another field is read", () => {
  const form = defineForm<Order>()({
    fields: {
      country: { Adapter: new Choice(), toPayload: ({ controlValue }) => controlValue },
      tags: { Adapter: new Tags(), toPayload: ({ controlValue }) => [...controlValue] },
      gift: { Adapter: new Switch(), toPayload: ({ controlValue }) => controlValue },
    },
    subscriptions: {
      gift: ({ on }) => on("country", "isDisabled", (isDisabled, gift) => gift.setControlValue(isDisabled)),
    },
  });
  const { rerender } = render(<OrderForm initial={form} />);
  rerender(<OrderForm initial={form} isDisabled />);
  expect(hook.form.controls.gift.controlValue).toBe(true);
});
