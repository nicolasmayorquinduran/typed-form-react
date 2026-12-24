import { useEffect, useState } from "react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { defineForm, ElementKind, ToPayloadError, useTypedForm, ValidationResultEnum } from "../src/index.js";
import { Field, FormState, layout } from "./FormState.js";

const meta: Meta = { title: "Hooks/useTypedForm" };
export default meta;

type Story = StoryObj;

const { Valid, Invalid } = ValidationResultEnum;

// ---- Sign up

interface Account {
  email: string;
  age: number;
  plan: string;
  password: string;
  confirmPassword: string;
  terms: boolean;
}

const accountForm = defineForm<Account>()({
  fields: {
    email: {
      kind: ElementKind.Email,
      toPayload: ({ controlValue }) => controlValue,
      rules: { required: { parameter: true, message: "Write your email" }, type: { message: "That is not an email" } },
    },
    age: {
      kind: ElementKind.Number,
      toPayload: ({ controlValue }) => {
        if (Number.isNaN(controlValue)) throw new ToPayloadError("Write your age");
        return controlValue;
      },
      rules: {
        required: { parameter: true, message: "Write your age" },
        min: { parameter: 18, message: "Adults only" },
        type: { message: "That is not a number" },
      },
    },
    plan: {
      kind: ElementKind.RadioGroup,
      toPayload: ({ controlValue }) => controlValue,
      rules: { required: { parameter: true, message: "Choose a plan" } },
    },
    password: {
      kind: ElementKind.Password,
      toPayload: ({ controlValue }) => controlValue,
      rules: { required: { parameter: true, message: "Write a password" }, minLength: { parameter: 8, message: "At least 8 characters" } },
    },
    confirmPassword: { kind: ElementKind.Password, toPayload: ({ controlValue }) => controlValue },
    terms: {
      kind: ElementKind.Checkbox,
      toPayload: ({ controlValue }) => controlValue,
      rules: { required: { parameter: true, message: "Accept the terms" } },
    },
  },
  subscriptions: {
    confirmPassword: ({ on }) =>
      on("password", "controlValue", (password, confirmPassword) =>
        confirmPassword.setCustomRule({
          name: "matchesPassword",
          validate: ({ controlValue }) => (controlValue === password ? Valid : Invalid),
          message: "The passwords are different",
        }),
      ),
  },
});

function SignUpForm() {
  const { form, register, handleSubmit, update } = useTypedForm(accountForm);
  const [sent, setSent] = useState<Account>();
  const { controls } = form;
  return (
    <div style={layout}>
      <form noValidate onSubmit={handleSubmit(setSent, () => setSent(undefined))}>
        <Field label="Email" control={controls.email}>
          <input {...register("email")} />
        </Field>
        <Field label="Age (try 1e)" control={controls.age}>
          <input {...register("age")} />
        </Field>
        <Field label="Plan" control={controls.plan}>
          <span>
            <input aria-label="Basic" {...register("plan", "basic")} /> Basic{" "}
            <input aria-label="Pro" {...register("plan", "pro")} /> Pro
          </span>
        </Field>
        <Field label="Password" control={controls.password}>
          <input {...register("password")} />
        </Field>
        <Field label="Repeat the password" control={controls.confirmPassword}>
          <input {...register("confirmPassword")} />
        </Field>
        <Field label="I accept the terms" control={controls.terms}>
          <input {...register("terms")} style={{ justifySelf: "start" }} />
        </Field>
        <button>Send</button>{" "}
        <button type="button" onClick={() => update((current) => current.reset())}>
          Reset
        </button>
        {sent && <p role="status">Sent for {sent.email}</p>}
      </form>
      <FormState form={form} />
    </div>
  );
}

/** Rules, a custom rule that depends on another field, and the focus on the first error. */
export const SignUp: Story = { render: () => <SignUpForm /> };

// ---- Lists

interface Contact {
  emails: string[];
  colors: string[];
}

const contactForm = defineForm<Contact>()({
  fields: {
    emails: {
      kind: ElementKind.Email,
      array: true,
      toPayload: ({ items }) => items.map((item) => item.controlValue),
      rules: { required: { parameter: true, message: "Write it or remove it" }, type: { message: "That is not an email" } },
      arrayRules: { required: { parameter: true, message: "Add an email" }, maxLength: { parameter: 3, message: "Three at most" } },
    },
    colors: {
      kind: ElementKind.Checkbox,
      array: true,
      toPayload: ({ items }) => items.filter((item) => item.checked).map((item) => String(item.key)),
      arrayRules: { minLength: { parameter: 2, message: "Choose two or more" } },
    },
  },
});

function ListsForm() {
  const { form, register, handleSubmit, update } = useTypedForm(contactForm);
  const [nextKey, setNextKey] = useState(1);
  const { emails, colors } = form.controls;
  const addEmail = () => {
    update((current) => current.addItem("emails", nextKey));
    setNextKey(nextKey + 1);
  };
  return (
    <div style={layout}>
      <form noValidate onSubmit={handleSubmit(() => {})}>
        {emails.items.map(({ key, control }) => (
          <Field key={key} label={`Email ${key}`} control={control}>
            <span>
              <input aria-label={`Email ${key}`} {...register("emails", key)} />{" "}
              <button type="button" onClick={() => update((current) => current.removeItem("emails", key))}>
                Remove {key}
              </button>
            </span>
          </Field>
        ))}
        <button type="button" onClick={addEmail}>
          Add an email
        </button>
        <fieldset>
          <legend>Colors</legend>
          {["red", "green", "blue"].map((color) => (
            <label key={color}>
              <input {...register("colors", color)} /> {color}{" "}
            </label>
          ))}
          {colors.isTouched && colors.validationState.errorsState.minLength?.result === Invalid && (
            <small role="alert">Choose two or more</small>
          )}
        </fieldset>
        <button>Send</button>
      </form>
      <FormState form={form} />
    </div>
  );
}

/** A list whose items the app adds and removes, and a list of checkboxes that fills itself. */
export const Lists: Story = { render: () => <ListsForm /> };

// ---- Saved data

interface Profile {
  name: string;
  country: string;
  birthday: string;
  photos: File[];
}

const profileForm = defineForm<Profile>()({
  fields: {
    name: { kind: ElementKind.Text, toPayload: ({ controlValue }) => controlValue, rules: { required: { parameter: true } } },
    country: { kind: ElementKind.Select, toPayload: ({ controlValue }) => controlValue },
    birthday: { kind: ElementKind.Date, toPayload: ({ controlValue }) => controlValue, rules: { max: { parameter: "2026-12-31" } } },
    photos: {
      kind: ElementKind.File,
      toPayload: ({ controlValue }) => [...controlValue],
      rules: { accept: { parameter: "image/*", message: "Only images" } },
    },
  },
}).patchControlValue({ name: "Ada", country: "co", birthday: "1990-12-10" });

function SavedDataForm() {
  const { form, register, update } = useTypedForm(profileForm);
  const [countries, setCountries] = useState<readonly string[]>([]);
  const [isSaving, setIsSaving] = useState(false);
  useEffect(() => {
    const timer = setTimeout(() => setCountries(["ar", "co", "es"]), 1000);
    return () => clearTimeout(timer);
  }, []);
  return (
    <div style={layout}>
      <form noValidate>
        <Field label="Name" control={form.controls.name}>
          <input {...register("name")} disabled={isSaving} />
        </Field>
        <Field label="Country (its options take one second to load)" control={form.controls.country}>
          <select {...register("country")} disabled={isSaving}>
            {countries.map((country) => (
              <option key={country}>{country}</option>
            ))}
          </select>
        </Field>
        <Field label="Birthday" control={form.controls.birthday}>
          <input {...register("birthday")} disabled={isSaving} />
        </Field>
        <Field label="Photos" control={form.controls.photos}>
          <input multiple {...register("photos")} disabled={isSaving} />
        </Field>
        <button type="button" onClick={() => setIsSaving(!isSaving)}>
          {isSaving ? "Enable" : "Disable"} every field
        </button>{" "}
        <button type="button" disabled={!form.hasChanged} onClick={() => update((current) => current.reset())}>
          Undo the changes
        </button>
      </form>
      <FormState form={form} />
    </div>
  );
}

/** Data from a server, options that load later, and fields that the app disables. */
export const SavedData: Story = { render: () => <SavedDataForm /> };
