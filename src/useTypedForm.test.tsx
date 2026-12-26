import { StrictMode, useState } from "react";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  defineForm,
  PayloadError,
  ReactFieldsetAdapter,
  ReactInputAdapter,
  ReactSelectAdapter,
  ReactTextareaAdapter,
  useTypedForm,
  ValidationResultEnum,
} from "./index.js";

// Real forms, used like a person does. What the core does is tested in typed-form.

afterEach(cleanup);

interface User {
  name: string;
  age: number;
  bio: string;
  terms: boolean;
  plan: string;
  country: string;
  languages: string[];
  photos: File[];
  emails: string[];
  colors: string[];
}

const userForm = defineForm<User>()({
  fields: {
    name: {
      Adapter: new ReactInputAdapter({ type: "text" }),
      toPayload: ({ controlValue }) => controlValue,
      rules: { required: { parameter: true, message: "Tell us your name" }, maxLength: { parameter: 20 } },
    },
    age: { Adapter: new ReactInputAdapter({ type: "number" }), toPayload: ({ controlValue }) => controlValue, rules: { min: { parameter: 18 } } },
    bio: { Adapter: new ReactTextareaAdapter(), toPayload: ({ controlValue }) => controlValue },
    terms: { Adapter: new ReactInputAdapter({ type: "checkbox" }), toPayload: ({ controlValue }) => controlValue },
    plan: { Adapter: new ReactFieldsetAdapter({ type: "radio" }), toPayload: ({ controlValue }) => controlValue },
    country: { Adapter: new ReactSelectAdapter({ type: "select-one" }), toPayload: ({ controlValue }) => controlValue },
    languages: { Adapter: new ReactSelectAdapter({ type: "select-multiple" }), toPayload: ({ controlValue }) => [...controlValue] },
    photos: { Adapter: new ReactInputAdapter({ type: "file" }), toPayload: ({ controlValue }) => [...controlValue] },
    emails: {
      Adapter: new ReactFieldsetAdapter({ type: "email" }),
      toPayload: ({ items }) => items.map((item) => item.controlValue),
    },
    colors: {
      Adapter: new ReactFieldsetAdapter({ type: "checkbox" }),
      toPayload: ({ items }) => items.filter((item) => item.checked).map((item) => String(item.key)),
    },
  },
});

const saved = userForm.patchControlValue({ name: "Ada", age: 36, terms: true, plan: "pro", country: "co", languages: ["es"] });

const useUserForm = (initial: typeof userForm) => useTypedForm(initial);

interface Props {
  readonly initial?: typeof userForm;
  readonly isDisabled?: boolean;
  readonly countries?: readonly string[];
  readonly onSave?: (user: User) => void;
  readonly onInvalid?: (error: PayloadError) => void;
}

/** What the last render got from the hook. */
let hook: ReturnType<typeof useUserForm>;

function UserForm({ initial = userForm, isDisabled = false, countries = ["co", "es"], onSave = () => {}, onInvalid }: Props) {
  hook = useUserForm(initial);
  const { form, register, handleSubmit } = hook;
  return (
    <form noValidate onSubmit={handleSubmit(onSave, onInvalid)}>
      <input aria-label="Name" {...register("name")} disabled={isDisabled} />
      <input aria-label="Age" {...register("age")} />
      <textarea aria-label="Bio" {...register("bio")} />
      <input aria-label="Terms" {...register("terms")} />
      <input aria-label="Basic" {...register("plan", "basic")} />
      <input aria-label="Pro" {...register("plan", "pro")} />
      <select aria-label="Country" {...register("country")}>
        <option value="">Choose one</option>
        {countries.map((country) => (
          <option key={country}>{country}</option>
        ))}
      </select>
      <select aria-label="Languages" {...register("languages")}>
        <option>es</option>
        <option>en</option>
      </select>
      <input aria-label="Photos" multiple {...register("photos")} />
      {form.controls.emails.items.map(({ key }) => (
        <input key={key} aria-label={`Email ${key}`} {...register("emails", key)} />
      ))}
      <input aria-label="Red" {...register("colors", "red")} />
      <input aria-label="Green" {...register("colors", "green")} />
      <button>Save</button>
    </form>
  );
}

const input = (label: string) => screen.getByLabelText<HTMLInputElement>(label);
const select = (label: string) => screen.getByLabelText<HTMLSelectElement>(label);

describe.each([
  { name: "normal", wrapper: undefined },
  { name: "StrictMode, which attaches every element twice", wrapper: StrictMode },
])("useTypedForm ($name)", ({ wrapper }) => {
  describe("loading", () => {
    it("reads every element, and the form has not changed", () => {
      render(<UserForm />, { wrapper });
      expect(hook.form.hasChanged).toBe(false);
      expect(hook.form.controls.plan.data.options.map((option) => option.value)).toEqual(["basic", "pro"]);
      expect(hook.form.controls.colors.items.map((item) => item.key)).toEqual(["red", "green"]);
    });

    it("shows the values that the form already had", () => {
      render(<UserForm initial={saved} />, { wrapper });
      expect(input("Name").value).toBe("Ada");
      expect(input("Age").value).toBe("36");
      expect(input("Terms").checked).toBe(true);
      expect(input("Basic").checked).toBe(false);
      expect(input("Pro").checked).toBe(true);
      expect(select("Country").value).toBe("co");
      expect([...select("Languages").selectedOptions].map((option) => option.value)).toEqual(["es"]);
      expect(hook.form.hasChanged).toBe(false);
    });

    it("gives each element the attributes of its field", () => {
      render(<UserForm />, { wrapper });
      expect(input("Name")).toMatchObject({ name: "name", type: "text", required: true, maxLength: 20 });
      expect(input("Age")).toMatchObject({ type: "number", min: "18" });
      expect(input("Pro")).toMatchObject({ name: "plan", type: "radio", value: "pro" });
      expect(input("Red")).toMatchObject({ name: "colors", type: "checkbox" });
      expect(select("Languages").multiple).toBe(true);
    });
  });

  it("a person fills in every field, and the payload has the right types", async () => {
    const person = userEvent.setup();
    const onSave = vi.fn<(user: User) => void>();
    const photo = new File(["a"], "photo.png", { type: "image/png" });
    render(<UserForm onSave={onSave} />, { wrapper });

    await person.type(input("Name"), "Ada");
    await person.type(input("Age"), "36");
    await person.type(input("Bio"), "Hello");
    await person.click(input("Terms"));
    await person.click(input("Basic"));
    await person.click(input("Pro"));
    await person.selectOptions(select("Country"), "es");
    await person.selectOptions(select("Languages"), ["es", "en"]);
    await person.upload(input("Photos"), photo);
    act(() => hook.update((form) => form.addItem("emails", "work")));
    await person.type(input("Email work"), "ada@work.com");
    await person.click(input("Green"));
    await person.click(screen.getByText("Save"));

    expect(onSave).toHaveBeenCalledExactlyOnceWith({
      name: "Ada",
      age: 36,
      bio: "Hello",
      terms: true,
      plan: "pro",
      country: "es",
      languages: ["es", "en"],
      photos: [photo],
      emails: ["ada@work.com"],
      colors: ["green"],
    });
    expect(hook.form.controls.photos.controlValue[0]).toBe(photo);
  });

  describe("submitting an invalid form", () => {
    it("focuses the first invalid field, marks it, and gives the reasons", async () => {
      const onSave = vi.fn();
      const onInvalid = vi.fn<(error: PayloadError) => void>();
      render(<UserForm onSave={onSave} onInvalid={onInvalid} />, { wrapper });
      expect(input("Name").getAttribute("aria-invalid")).toBeNull();

      await userEvent.click(screen.getByText("Save"));
      expect(onSave).not.toHaveBeenCalled();
      expect(onInvalid.mock.calls[0]?.[0].reasons).toEqual([
        { field: "name", rule: "required", message: "Tell us your name" },
      ]);
      expect(document.activeElement).toBe(input("Name"));
      expect(input("Name").getAttribute("aria-invalid")).toBe("true");
    });

    it("focuses it too when there is no onInvalid", async () => {
      render(<UserForm />, { wrapper });
      await userEvent.click(screen.getByText("Save"));
      expect(document.activeElement).toBe(input("Name"));
    });
  });

  it("knows which field is focused, and touches it when it loses the focus", async () => {
    render(<UserForm />, { wrapper });
    await userEvent.click(input("Name"));
    expect(hook.form.controls.name).toMatchObject({ isFocused: true, isTouched: false });
    await userEvent.tab();
    expect(hook.form.controls.name).toMatchObject({ isFocused: false, isTouched: true });
  });

  describe("changes that come from the app", () => {
    it("update shows the new values, and reset the initial ones", () => {
      render(<UserForm initial={saved} />, { wrapper });
      act(() => hook.update((form) => form.setControlValue({ name: "Grace", plan: "basic", country: "es" })));
      expect(input("Name").value).toBe("Grace");
      expect(input("Basic").checked).toBe(true);
      expect(select("Country").value).toBe("es");
      expect(hook.form.hasChanged).toBe(true);

      act(() => hook.update((form) => form.reset()));
      expect(input("Name").value).toBe("Ada");
      expect(input("Pro").checked).toBe(true);
      expect(select("Country").value).toBe("co");
      expect(hook.form.hasChanged).toBe(false);
    });

    it("two updates in a row both count", () => {
      render(<UserForm />, { wrapper });
      act(() => {
        hook.update((form) => form.setControlValue({ name: "Ada" }));
        hook.update((form) => form.setControlValue({ age: 36 }));
      });
      expect(input("Name").value).toBe("Ada");
      expect(input("Age").value).toBe("36");
    });

    it("reads that the app disabled an element", () => {
      const { rerender } = render(<UserForm />, { wrapper });
      expect(hook.form.controls.name.validationState.result).toBe(ValidationResultEnum.Invalid);
      rerender(<UserForm isDisabled />);
      expect(hook.form.controls.name.validationState.result).toBe(ValidationResultEnum.NotApplicable);
      rerender(<UserForm />);
      expect(hook.form.controls.name.isDisabled).toBe(false);
    });

    it("keeps a saved option while the options are loading", () => {
      const { rerender } = render(<UserForm initial={saved} countries={[]} />, { wrapper });
      expect(hook.form.controls.country.controlValue).toBe("co");
      expect(hook.form.controls.country.validationState.result).toBe(ValidationResultEnum.Invalid);

      rerender(<UserForm initial={saved} countries={["es", "co"]} />);
      expect(select("Country").value).toBe("co");
      expect(hook.form.controls.country.validationState.result).toBe(ValidationResultEnum.Valid);
      expect(hook.form.hasChanged).toBe(false);
    });

    it("empties a file input when its files are removed", async () => {
      render(<UserForm />, { wrapper });
      await userEvent.upload(input("Photos"), new File(["a"], "photo.png"));
      expect(input("Photos").files).toHaveLength(1);
      act(() => hook.update((form) => form.reset()));
      expect(hook.form.controls.photos.controlValue).toEqual([]);
      expect(input("Photos").value).toBe("");
    });

    it("keeps files that the app set, although the input cannot show them", () => {
      const photo = new File(["a"], "photo.png");
      render(<UserForm />, { wrapper });
      act(() => hook.update((form) => form.setControlValue({ photos: [photo] })));
      expect(hook.form.controls.photos.controlValue).toEqual([photo]);
    });

    it("removes an item of a list, and it does not come back", () => {
      render(<UserForm />, { wrapper });
      act(() => hook.update((form) => form.addItem("emails", 1).addItem("emails", 2)));
      act(() => hook.update((form) => form.removeItem("emails", 1)));
      expect(screen.queryByLabelText("Email 1")).toBeNull();
      expect(hook.form.controls.emails.items.map((item) => item.key)).toEqual([2]);
    });
  });
});

describe("unreadable text, such as 1e in a number", () => {
  it("is Invalid, and reset empties the input", () => {
    render(<UserForm />);
    // jsdom has no `badInput`: this is what a browser reports.
    let text = "1e";
    Object.defineProperty(input("Age"), "validity", { get: () => ({ badInput: text !== "" }) });
    Object.defineProperty(input("Age"), "value", { get: () => "", set: (value: string) => { text = value; }, configurable: true });
    fireEvent.input(input("Age"));
    act(() => hook.update((form) => form.updateField("age", input("Age"))));
    expect(hook.form.controls.age.validationState.result).toBe(ValidationResultEnum.Invalid);
    expect(text).toBe("1e");

    act(() => hook.update((form) => form.reset()));
    expect(text).toBe("");
    expect(hook.form.controls.age.validationState.result).toBe(ValidationResultEnum.NotApplicable);
  });
});

describe("a field that is only shown sometimes", () => {
  it("keeps its value while it is hidden", async () => {
    const form = defineForm<{ nickname: string }>()({
      fields: { nickname: { Adapter: new ReactInputAdapter({ type: "text" }), toPayload: ({ controlValue }) => controlValue } },
    });
    function Toggle() {
      const [isShown, setIsShown] = useState(true);
      const { register } = useTypedForm(form);
      return (
        <>
          {isShown && <input aria-label="Nickname" {...register("nickname")} />}
          <button onClick={() => setIsShown(!isShown)}>Toggle</button>
        </>
      );
    }
    render(<Toggle />);
    await userEvent.type(input("Nickname"), "ada");
    await userEvent.click(screen.getByText("Toggle"));
    expect(screen.queryByLabelText("Nickname")).toBeNull();
    await userEvent.click(screen.getByText("Toggle"));
    expect(input("Nickname").value).toBe("ada");
  });
});

describe.each([
  { name: "normal", wrapper: undefined },
  { name: "StrictMode", wrapper: StrictMode },
])("a radio group whose radios leave the page ($name)", ({ wrapper }) => {
  const seen = vi.fn<(plan: string) => void>();
  const form = defineForm<{ plan: string; notes: string }>()({
    fields: {
      plan: { Adapter: new ReactFieldsetAdapter({ type: "radio" }), toPayload: ({ controlValue }) => controlValue },
      notes: { Adapter: new ReactInputAdapter({ type: "text" }), toPayload: ({ controlValue }) => controlValue },
    },
    subscriptions: {
      notes: ({ on }) =>
        on("plan", "controlValue", (plan, notes) => {
          seen(plan);
          return notes;
        }),
    },
  });
  const usePlanForm = () => useTypedForm(form);
  let planHook: ReturnType<typeof usePlanForm>;

  function Plan({ options }: { readonly options: readonly string[] }) {
    planHook = usePlanForm();
    return options.map((option) => <input key={option} aria-label={option} {...planHook.register("plan", option)} />);
  }

  /** The state is in the child, so the component with the hook doesn't render again. */
  function Child({ register }: Pick<ReturnType<typeof usePlanForm>, "register">) {
    const [hasPro, setHasPro] = useState(true);
    return (
      <>
        <input aria-label="basic" {...register("plan", "basic")} />
        {hasPro && <input aria-label="pro" {...register("plan", "pro")} />}
        <button onClick={() => setHasPro(false)}>Without pro</button>
      </>
    );
  }

  it.each(["basic", "pro"])("keeps the value %s while the whole group is hidden", async (option) => {
    const { rerender } = render(<Plan options={["basic", "pro"]} />, { wrapper });
    await userEvent.click(input(option));
    seen.mockClear();

    rerender(<Plan options={[]} />);
    expect(planHook.form.controls.plan.controlValue).toBe(option);
    rerender(<Plan options={["basic", "pro"]} />);
    expect(input(option).checked).toBe(true);
    expect(planHook.form.controls.plan.validationState.result).toBe(ValidationResultEnum.Valid);
    expect(seen).not.toHaveBeenCalled(); // the other fields never see it empty
  });

  it("loses the value when only the checked radio leaves", async () => {
    const { rerender } = render(<Plan options={["basic", "pro"]} />, { wrapper });
    await userEvent.click(input("pro"));
    rerender(<Plan options={["basic"]} />);
    expect(planHook.form.controls.plan.controlValue).toBe("");
  });

  it("also when only a child component renders", async () => {
    function Parent() {
      planHook = usePlanForm();
      return <Child register={planHook.register} />;
    }
    render(<Parent />, { wrapper });
    await userEvent.click(input("pro"));
    await userEvent.click(screen.getByText("Without pro"));
    expect(planHook.form.controls.plan.data).toMatchObject({ controlValue: "", options: [{ value: "basic" }] });
  });
});

it("checks the names and the extra argument of register", () => {
  render(<UserForm />);
  const { register } = hook;
  // Only for the compiler: these lines never run.
  const _wrong = () => {
    // @ts-expect-error there is no such field
    register("surname");
    // @ts-expect-error a radio needs its option
    register("plan");
    // @ts-expect-error an item needs its key
    register("emails");
    // @ts-expect-error a text field takes nothing else
    register("name", "x");
  };
  expect(_wrong).toBeTypeOf("function");
});
