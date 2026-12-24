import { useEffect, useState } from "react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import {
  defineForm,
  ElementKind,
  ToPayloadError,
  useTypedForm,
  ValidationResultEnum,
} from "../src/index.js";
import { FormState } from "./FormState.js";
import "./stories.css";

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
      rules: {
        required: { parameter: true, message: "Write your email" },
        type: { message: "That is not an email" },
      },
    },
    age: {
      kind: ElementKind.Number,
      toPayload: ({ controlValue }) => {
        if (Number.isNaN(controlValue))
          throw new ToPayloadError("Write your age");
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
      rules: {
        required: { parameter: true, message: "Write a password" },
        minLength: { parameter: 8, message: "At least 8 characters" },
      },
    },
    confirmPassword: {
      kind: ElementKind.Password,
      toPayload: ({ controlValue }) => controlValue,
    },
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
          validate: ({ controlValue }) =>
            controlValue === password ? Valid : Invalid,
          message: "The passwords are different",
        }),
      ),
  },
});

function SignUpForm() {
  const { form, register, handleSubmit, update } = useTypedForm(accountForm);
  const [sent, setSent] = useState<Account>();
  return (
    <div className="story">
      <button onClick={() => form.controls.age.focusElement()}>Focus age</button>
      <form
        noValidate
        onSubmit={handleSubmit(setSent, () => setSent(undefined))}
      >
        <label>
          Email
          <input {...register("email")} />
        </label>
        <label>
          Age (try 1e)
          <input {...register("age")} />
        </label>
        <fieldset>
          <legend>Plan</legend>
          <input aria-label="Basic" {...register("plan", "basic")} /> Basic{" "}
          <input aria-label="Pro" {...register("plan", "pro")} /> Pro
        </fieldset>
        <label>
          Password
          <input {...register("password")} />
        </label>
        <label>
          Repeat the password
          <input {...register("confirmPassword")} />
        </label>
        <label>
          I accept the terms
          <input {...register("terms")} />
        </label>
        <button>Send</button>{" "}
        <button
          type="button"
          onClick={() => update((current) => current.reset())}
        >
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
      rules: {
        required: { parameter: true, message: "Write it or remove it" },
        type: { message: "That is not an email" },
      },
      arrayRules: {
        required: { parameter: true, message: "Add an email" },
        maxLength: { parameter: 3, message: "Three at most" },
      },
    },
    colors: {
      kind: ElementKind.Checkbox,
      array: true,
      toPayload: ({ items }) =>
        items.filter((item) => item.checked).map((item) => String(item.key)),
      arrayRules: {
        minLength: { parameter: 2, message: "Choose two or more" },
      },
    },
  },
});

function ListsForm() {
  const { form, register, handleSubmit, update } = useTypedForm(contactForm);
  const [nextKey, setNextKey] = useState(1);
  const addEmail = () => {
    update((current) => current.addItem("emails", nextKey));
    setNextKey(nextKey + 1);
  };
  return (
    <div className="story">
      <form noValidate onSubmit={handleSubmit(() => {})}>
        {form.controls.emails.items.map(({ key }) => (
          <div key={key}>
            <input aria-label={`Email ${key}`} {...register("emails", key)} />{" "}
            <button
              type="button"
              onClick={() =>
                update((current) => current.removeItem("emails", key))
              }
            >
              Remove {key}
            </button>
          </div>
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
    name: {
      kind: ElementKind.Text,
      toPayload: ({ controlValue }) => controlValue,
      rules: { required: { parameter: true } },
    },
    country: {
      kind: ElementKind.Select,
      toPayload: ({ controlValue }) => controlValue,
    },
    birthday: {
      kind: ElementKind.Date,
      toPayload: ({ controlValue }) => controlValue,
      rules: { max: { parameter: "2026-12-31" } },
    },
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
    <div className="story">
      <form noValidate>
        <label>
          Name
          <input {...register("name")} disabled={isSaving} />
        </label>
        <label>
          Country (its options take one second to load)
          <select {...register("country")} disabled={isSaving}>
            {countries.map((country) => (
              <option key={country}>{country}</option>
            ))}
          </select>
        </label>
        <label>
          Birthday
          <input {...register("birthday")} disabled={isSaving} />
        </label>
        <label>
          Photos
          <input multiple {...register("photos")} disabled={isSaving} />
        </label>
        <button type="button" onClick={() => setIsSaving(!isSaving)}>
          {isSaving ? "Enable" : "Disable"} every field
        </button>{" "}
        <button
          type="button"
          disabled={!form.hasChanged}
          onClick={() => update((current) => current.reset())}
        >
          Undo the changes
        </button>
      </form>
      <FormState form={form} />
    </div>
  );
}

/** Data from a server, options that load later, and fields that the app disables. */
export const SavedData: Story = { render: () => <SavedDataForm /> };
