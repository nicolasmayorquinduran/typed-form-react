import { type ReactNode, type Ref, useId, useState } from "react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import {
  defineForm,
  type FieldsetOption,
  type FieldsetRenderContext,
  type InputElementProps,
  type InputRenderContext,
  type InputType,
  type ItemKey,
  ReactFieldsetAdapter,
  ReactInputAdapter,
  ReactSelectAdapter,
  type SelectRenderContext,
  useTypedForm,
  ValidationResultEnum,
  type ValidationsState,
} from "../src/index.js";
import { FormState } from "./FormState.js";
import "./stories.css";

// The examples of "Your own components", in the README. Each one is an adapter and a small form that uses it.

const meta: Meta = { title: "Guides/Custom adapters" };
export default meta;

type Story = StoryObj;

/** The message of the first rule that fails, once the person has left the field. */
function errorOf(control: { readonly isTouched: boolean; readonly validationState: ValidationsState<string> }): string | undefined {
  const { errorsState, customErrors } = control.validationState;
  const errors = [...Object.values(errorsState), ...Object.values(customErrors)];
  return control.isTouched ? errors.find((error) => error?.result === ValidationResultEnum.Invalid)?.message : undefined;
}

// ---- 1. An input of the design system

/** The component of a design system. It knows nothing about forms, and names its props in its own way. */
function TextField({
  label,
  errorText,
  isDisabled,
  inputRef,
  ...input
}: Omit<InputElementProps, "ref"> & {
  readonly label: string;
  readonly errorText?: string;
  readonly isDisabled?: boolean;
  readonly inputRef: Ref<HTMLInputElement>;
}) {
  const id = useId();
  return (
    <div className="ds-field">
      <label htmlFor={id}>{label}</label>
      <input {...input} id={id} ref={inputRef} disabled={isDisabled} aria-describedby={`${id}-error`} />
      <p id={`${id}-error`}>{errorText}</p>
    </div>
  );
}

interface TextFieldUi {
  readonly label: string;
  readonly disabled?: boolean;
}

class TextFieldAdapter<Type extends InputType> extends ReactInputAdapter<Type, TextFieldUi> {
  override render({ props: { ref, ...props }, control, ui }: InputRenderContext<Type, TextFieldUi>) {
    return <TextField {...props} inputRef={ref} label={ui.label} isDisabled={ui.disabled} errorText={errorOf(control)} />;
  }
}

const loginForm = defineForm<{ email: string; age: number }>()({
  fields: {
    email: {
      Adapter: new TextFieldAdapter({ type: "email" }),
      toPayload: ({ controlValue }) => controlValue,
      rules: { required: { parameter: true, message: "Write your email" }, type: { message: "That is not an email" } },
    },
    age: {
      Adapter: new TextFieldAdapter({ type: "number" }),
      toPayload: ({ controlValue }) => controlValue,
      rules: { required: { parameter: true, message: "Write your age" }, min: { parameter: 18, message: "Adults only" } },
    },
  },
});

function DesignSystemInputForm() {
  const { form, fields, handleSubmit } = useTypedForm(loginForm);
  return (
    <div className="story">
      <form noValidate onSubmit={handleSubmit(() => {})}>
        <fields.email label="Email" />
        <fields.age label="Age" />
        <button>Send</button>
      </form>
      <FormState form={form} />
    </div>
  );
}

/** One adapter for every type of input, over a component with its own names for the props. */
export const DesignSystemInput: Story = { render: () => <DesignSystemInputForm /> };

// ---- 2. A select

interface SelectFieldUi {
  readonly label: string;
  readonly options: readonly string[];
}

class SelectField extends ReactSelectAdapter<"select-one", SelectFieldUi> {
  constructor() {
    super({ type: "select-one" });
  }

  override render({ props, control, ui }: SelectRenderContext<"select-one", SelectFieldUi>) {
    return (
      <div className="ds-field">
        <label>
          {ui.label}
          <select {...props}>
            <option value="">Choose one</option>
            {ui.options.map((option) => (
              <option key={option}>{option}</option>
            ))}
          </select>
        </label>
        <p>{errorOf(control)}</p>
      </div>
    );
  }
}

const countryForm = defineForm<{ country: string }>()({
  fields: {
    country: {
      Adapter: new SelectField(),
      toPayload: ({ controlValue }) => controlValue,
      rules: { required: { parameter: true, message: "Choose a country" } },
    },
  },
});

function SelectForm() {
  const { form, fields, handleSubmit } = useTypedForm(countryForm);
  return (
    <div className="story">
      <form noValidate onSubmit={handleSubmit(() => {})}>
        <fields.country label="Country" options={["ar", "co", "es"]} />
        <button>Send</button>
      </form>
      <FormState form={form} />
    </div>
  );
}

/** Its options come from the app, in `ui`. */
export const Select: Story = { render: () => <SelectForm /> };

// ---- 3. Options: radios and checkboxes

interface CardsUi {
  readonly legend: ReactNode;
  readonly options: readonly FieldsetOption[];
}

/** The same cards choose one option with radios, or several with checkboxes. */
class CardsAdapter<Type extends "radio" | "checkbox"> extends ReactFieldsetAdapter<Type, CardsUi> {
  override render({ register, control, ui }: FieldsetRenderContext<Type, CardsUi>) {
    return (
      <fieldset className="ds-cards">
        <legend>{ui.legend}</legend>
        {ui.options.map(({ value, label = value, disabled }) => (
          <label key={value}>
            <input {...register(value)} disabled={disabled} /> {label}
          </label>
        ))}
        <p>{errorOf(control)}</p>
      </fieldset>
    );
  }
}

const orderForm = defineForm<{ plan: string; extras: string[] }>()({
  fields: {
    plan: {
      Adapter: new CardsAdapter({ type: "radio" }),
      toPayload: ({ controlValue }) => controlValue, // one string
      rules: { required: { parameter: true, message: "Choose a plan" } },
    },
    extras: {
      Adapter: new CardsAdapter({ type: "checkbox" }),
      toPayload: ({ items }) => items.filter((item) => item.checked).map((item) => String(item.key)), // a list
      arrayRules: { maxLength: { parameter: 2, message: "Two at most" } },
    },
  },
});

function OptionCardsForm() {
  const { form, fields, handleSubmit } = useTypedForm(orderForm);
  return (
    <div className="story">
      <form noValidate onSubmit={handleSubmit(() => {})}>
        <fields.plan legend="Plan" options={[{ value: "basic" }, { value: "pro" }, { value: "team", disabled: true }]} />
        <fields.extras legend="Extras" options={[{ value: "backup" }, { value: "support" }, { value: "domain" }]} />
        <button>Send</button>
      </form>
      <FormState form={form} />
    </div>
  );
}

/** With radios the field has one value. With checkboxes it's a list. */
export const OptionCards: Story = { render: () => <OptionCardsForm /> };

// ---- 4. A list whose items the person adds and removes

interface GuestsUi {
  readonly onAdd: () => void;
  readonly onRemove: (key: ItemKey) => void;
}

class GuestList extends ReactFieldsetAdapter<"email", GuestsUi> {
  constructor() {
    super({ type: "email" });
  }

  override render({ register, control, ui }: FieldsetRenderContext<"email", GuestsUi>) {
    return (
      <fieldset>
        <legend>Guests</legend>
        {control.items.map(({ key, control: guest }, i) => (
          <div key={key} className="ds-field">
            <input aria-label={`Guest ${i + 1}`} {...register(key)} />{" "}
            <button type="button" aria-label={`Remove guest ${i + 1}`} onClick={() => ui.onRemove(key)}>
              Remove
            </button>
            <p>{errorOf(guest)}</p>
          </div>
        ))}
        <button type="button" onClick={ui.onAdd}>
          Add a guest
        </button>
        <p>{errorOf(control)}</p>
      </fieldset>
    );
  }
}

const partyForm = defineForm<{ guests: string[] }>()({
  fields: {
    guests: {
      Adapter: new GuestList(),
      toPayload: ({ items }) => items.map((item) => item.controlValue),
      rules: { required: { parameter: true, message: "Write it or remove it" }, type: { message: "That is not an email" } }, // each item
      arrayRules: { maxLength: { parameter: 3, message: "Three at most" } }, // the list
    },
  },
}).patchControlValue({ guests: [{ key: "first", controlValue: "" }] });

function DynamicListForm() {
  const { form, fields, update, handleSubmit } = useTypedForm(partyForm);
  const [nextKey, setNextKey] = useState(1);
  const addGuest = () => {
    update((current) => current.addItem("guests", nextKey));
    setNextKey(nextKey + 1);
  };
  return (
    <div className="story">
      <form noValidate onSubmit={handleSubmit(() => {})}>
        <fields.guests onAdd={addGuest} onRemove={(key) => update((current) => current.removeItem("guests", key))} />
        <button>Send</button>
      </form>
      <FormState form={form} />
    </div>
  );
}

/** Each item has its own control, with its own errors. The list has the errors of `arrayRules`. */
export const DynamicList: Story = { render: () => <DynamicListForm /> };

// ---- 5. Components without a native element

/** A menu that only says which option was chosen. */
function Dropdown({
  options,
  onValueChange,
  children,
}: {
  readonly options: readonly string[];
  readonly onValueChange: (value: string) => void;
  readonly children: (toggle: () => void, isOpen: boolean) => ReactNode;
}) {
  const [isOpen, setIsOpen] = useState(false);
  return (
    <div>
      {children(() => setIsOpen(!isOpen), isOpen)}
      {isOpen && (
        <ul className="ds-menu">
          {options.map((option) => (
            <li key={option}>
              <button
                type="button"
                onClick={() => {
                  onValueChange(option);
                  setIsOpen(false);
                }}
              >
                {option}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

class DropdownAdapter extends ReactSelectAdapter<"select-one", SelectFieldUi> {
  constructor() {
    super({ type: "select-one" });
  }

  override render({ control, setValue, target, ui }: SelectRenderContext<"select-one", SelectFieldUi>) {
    return (
      <div className="ds-field">
        <Dropdown options={ui.options} onValueChange={setValue}>
          {(toggle, isOpen) => (
            <button type="button" aria-expanded={isOpen} onClick={toggle} {...target}>
              {ui.label}: {control.controlValue || "choose one"}
            </button>
          )}
        </Dropdown>
        <p>{errorOf(control)}</p>
      </div>
    );
  }
}

class RatingAdapter extends ReactInputAdapter<"number", { readonly label: string }> {
  constructor() {
    super({ type: "number" });
  }

  override render({ control, setValue, target, ui }: InputRenderContext<"number", { readonly label: string }>) {
    return (
      <div className="ds-field" role="group" aria-label={ui.label}>
        {ui.label}:{" "}
        {[1, 2, 3, 4, 5].map((stars) => (
          // The first star takes the focus.
          <button key={stars} type="button" aria-label={`${stars} stars`} onClick={() => setValue(stars)} {...(stars === 1 && target)}>
            {stars <= control.controlValue ? "★" : "☆"}
          </button>
        ))}
        <p>{errorOf(control)}</p>
      </div>
    );
  }
}

const reviewForm = defineForm<{ country: string; rating: number }>()({
  fields: {
    country: {
      Adapter: new DropdownAdapter(),
      toPayload: ({ controlValue }) => controlValue,
      rules: { required: { parameter: true, message: "Choose a country" } },
    },
    rating: {
      Adapter: new RatingAdapter(),
      toPayload: ({ controlValue }) => controlValue,
      rules: { required: { parameter: true, message: "Give it a rating" } },
    },
  },
});

function WithoutNativeElementForm() {
  const { form, fields, update, handleSubmit } = useTypedForm(reviewForm);
  return (
    <div className="story">
      <form noValidate onSubmit={handleSubmit(() => {})}>
        <fields.country label="Country" options={["ar", "co", "es"]} />
        <fields.rating label="Rating" />
        <button>Send</button>{" "}
        <button type="button" onClick={() => update((current) => current.reset())}>
          Reset
        </button>
      </form>
      <FormState form={form} />
    </div>
  );
}

/** They use `setValue` and `target` instead of `props`. */
export const WithoutNativeElement: Story = { render: () => <WithoutNativeElementForm /> };
