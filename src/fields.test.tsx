import { StrictMode, useState } from "react";
import { act, cleanup, render, screen } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  defineForm,
  type FieldsetRenderContext,
  type InputRenderContext,
  type InputType,
  ReactFieldsetAdapter,
  ReactInputAdapter,
  ReactSelectAdapter,
  ReactTextareaAdapter,
  useTypedForm,
  ValidationResultEnum,
} from "./index.js";

// `fields`: the components that the adapters render. What `register` gives them is in useTypedForm.test.tsx.

afterEach(cleanup);

// What an app writes: a `render`, and nothing about refs, events or how an element is read

interface LabelUi {
  readonly label: string;
  readonly disabled?: boolean;
}

/** One adapter for every type of input. */
class LabeledInput<Type extends InputType> extends ReactInputAdapter<Type, LabelUi> {
  override render({ props, control, ui }: InputRenderContext<Type, LabelUi>) {
    return (
      <>
        <label>
          {ui.label}
          <input {...props} disabled={ui.disabled} />
        </label>
        {control.isTouched && control.validationState.result === ValidationResultEnum.Invalid && <em>{ui.label} is wrong</em>}
      </>
    );
  }
}

class EmailInput extends LabeledInput<"email"> {
  constructor() {
    super({ type: "email" });
  }
}

interface EmailsUi {
  readonly onRemove: (key: string | number) => void;
}

class EmailList extends ReactFieldsetAdapter<"email", EmailsUi> {
  constructor() {
    super({ type: "email" });
  }
  override render({ register, control, ui }: FieldsetRenderContext<"email", EmailsUi>) {
    return control.items.map(({ key }) => (
      <div key={key}>
        <input aria-label={`Email ${key}`} {...register(key)} />
        <button type="button" onClick={() => ui.onRemove(key)}>
          Remove {key}
        </button>
      </div>
    ));
  }
}

interface User {
  email: string;
  age: number;
  bio: string;
  plan: string;
  country: string;
  colors: string[];
  others: string[];
}

const userForm = defineForm<User>()({
  fields: {
    email: {
      Adapter: new EmailInput(),
      toPayload: ({ controlValue }) => controlValue,
      rules: { required: { parameter: true, message: "Write your email" } },
    },
    age: { Adapter: new LabeledInput({ type: "number" }), toPayload: ({ controlValue }) => controlValue },
    bio: { Adapter: new ReactTextareaAdapter(), toPayload: ({ controlValue }) => controlValue },
    plan: { Adapter: new ReactFieldsetAdapter({ type: "radio" }), toPayload: ({ controlValue }) => controlValue },
    country: { Adapter: new ReactSelectAdapter({ type: "select-one" }), toPayload: ({ controlValue }) => controlValue },
    colors: {
      Adapter: new ReactFieldsetAdapter({ type: "checkbox" }),
      toPayload: ({ items }) => items.filter((item) => item.checked).map((item) => String(item.key)),
    },
    others: { Adapter: new EmailList(), toPayload: ({ items }) => items.map((item) => item.controlValue) },
  },
});

const useUserForm = () => useTypedForm(userForm);
let hook: ReturnType<typeof useUserForm>;

const plans = [{ value: "basic", label: "Basic" }, { value: "pro", label: "Pro" }];
const colors = [{ value: "red" }, { value: "green" }];

function UserForm({ onSave = () => {}, isDisabled }: { readonly onSave?: (user: User) => void; readonly isDisabled?: boolean }) {
  hook = useUserForm();
  const { fields, handleSubmit, update } = hook;
  return (
    <form noValidate onSubmit={handleSubmit(onSave)}>
      <fields.email label="Email" disabled={isDisabled} />
      <fields.age label="Age" />
      <fields.bio aria-label="Bio" rows={3} />
      <fields.plan legend="Plan" options={plans} disabled={isDisabled} />
      <fields.country aria-label="Country">
        <option value="">Choose one</option>
        <option>co</option>
      </fields.country>
      <fields.colors legend="Colors" options={colors} />
      <fields.others onRemove={(key) => update((form) => form.removeItem("others", key))} />
      <button>Save</button>
    </form>
  );
}

const input = (label: string) => screen.getByLabelText<HTMLInputElement>(label);

describe.each([
  { name: "normal", wrapper: undefined },
  { name: "StrictMode", wrapper: StrictMode },
])("fields ($name)", ({ wrapper }) => {
  it("render each adapter with the attributes of its field and the props of the app", () => {
    render(<UserForm />, { wrapper });
    expect(input("Email")).toMatchObject({ name: "email", type: "email", required: true });
    expect(input("Age").type).toBe("number");
    expect(input("Bio")).toMatchObject({ name: "bio", rows: 3 });
    expect(input("Pro")).toMatchObject({ name: "plan", type: "radio", value: "pro" });
    expect(input("green")).toMatchObject({ name: "colors", type: "checkbox" });
    expect(hook.form.hasChanged).toBe(false);
  });

  it("a person fills in the form, and the payload has the right types", async () => {
    const person = userEvent.setup();
    const onSave = vi.fn<(user: User) => void>();
    render(<UserForm onSave={onSave} />, { wrapper });
    await person.type(input("Email"), "ada@work.com");
    await person.type(input("Age"), "36");
    await person.type(input("Bio"), "Hello");
    await person.click(input("Pro"));
    await person.selectOptions(input("Country"), "co");
    await person.click(input("green"));
    act(() => hook.update((form) => form.addItem("others", 1).addItem("others", 2)));
    await person.type(input("Email 1"), "a@b.co");
    await person.click(screen.getByText("Remove 2"));
    await person.click(screen.getByText("Save"));
    expect(onSave).toHaveBeenCalledExactlyOnceWith({
      email: "ada@work.com",
      age: 36,
      bio: "Hello",
      plan: "pro",
      country: "co",
      colors: ["green"],
      others: ["a@b.co"],
    });
  });

  it("keep the same element while the person types, so the focus stays", async () => {
    render(<UserForm />, { wrapper });
    const element = input("Email");
    await userEvent.type(element, "ada");
    expect(input("Email")).toBe(element);
    expect(document.activeElement).toBe(element);
    expect(element.value).toBe("ada");
  });

  it("focus the first invalid one, whose render sees its state", async () => {
    render(<UserForm />, { wrapper });
    await userEvent.click(screen.getByText("Save"));
    expect(document.activeElement).toBe(input("Email"));
    expect(screen.getByText("Email is wrong")).toBeTruthy();
  });

  it("tell the form that the app disabled them", () => {
    const { rerender } = render(<UserForm />, { wrapper });
    rerender(<UserForm isDisabled />);
    expect(hook.form.controls.email.isDisabled).toBe(true);
    expect(hook.form.controls.plan.isDisabled).toBe(true);
    rerender(<UserForm />);
    expect(hook.form.controls.email.isDisabled).toBe(false);
  });

  it("also when only a child component renders", async () => {
    function Child({ fields }: Pick<ReturnType<typeof useUserForm>, "fields">) {
      const [isDisabled, setIsDisabled] = useState(false);
      return (
        <>
          <fields.email label="Email" disabled={isDisabled} />
          <button onClick={() => setIsDisabled(true)}>Disable</button>
        </>
      );
    }
    function Parent() {
      hook = useUserForm();
      return <Child fields={hook.fields} />;
    }
    render(<Parent />, { wrapper });
    await userEvent.click(screen.getByText("Disable"));
    expect(hook.form.controls.email.isDisabled).toBe(true);
  });
});

it("two forms that share their adapters don't mix their values or their focus", async () => {
  const hooks: ReturnType<typeof useUserForm>[] = [];
  function One({ index }: { readonly index: number }) {
    const own = useUserForm();
    hooks[index] = own;
    return <own.fields.email label={`Email of ${index}`} />;
  }
  render([<One key={0} index={0} />, <One key={1} index={1} />]);
  await userEvent.type(input("Email of 0"), "ada");
  expect(input("Email of 1").value).toBe("");
  act(() => void hooks[1]?.form.focusField("email"));
  expect(document.activeElement).toBe(input("Email of 1"));
});

it("checks the props of each field", () => {
  render(<UserForm />);
  const { fields } = hook;
  // Only for the compiler: these lines never run.
  const _wrong = () => [
    // @ts-expect-error its adapter needs a label
    <fields.email />,
    // @ts-expect-error its adapter has no such prop
    <fields.email label="Email" color="red" />,
    // @ts-expect-error the form decides the value
    <fields.bio value="x" />,
    // @ts-expect-error there is no such field
    <fields.surname />,
  ];
  expect(_wrong).toBeTypeOf("function");
});
