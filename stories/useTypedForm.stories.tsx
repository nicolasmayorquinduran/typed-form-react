import { useEffect, useState } from "react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import {
  defineForm,
  ReactFieldsetAdapter,
  ReactSelectAdapter,
  ToPayloadError,
  useTypedForm,
  ValidationResultEnum,
} from "../src/index.js";
import { EmailInput, EmailList, LabeledInput } from "./adapters.js";
import { typedFormCodeOf } from "./codeOf.js";
import { ExampleCode } from "./ExampleCode.js";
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
      Adapter: new EmailInput(),
      toPayload: ({ controlValue }) => controlValue,
      rules: {
        required: { parameter: true, message: "Write your email" },
        type: { message: "That is not an email" },
      },
    },
    age: {
      Adapter: new LabeledInput({ type: "number" }),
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
      Adapter: new ReactFieldsetAdapter({ type: "radio" }),
      toPayload: ({ controlValue }) => controlValue,
      rules: { required: { parameter: true, message: "Choose a plan" } },
    },
    password: {
      Adapter: new LabeledInput({ type: "password" }),
      toPayload: ({ controlValue }) => controlValue,
      rules: {
        required: { parameter: true, message: "Write a password" },
        minLength: { parameter: 8, message: "At least 8 characters" },
      },
    },
    confirmPassword: {
      Adapter: new LabeledInput({ type: "password" }),
      toPayload: ({ controlValue }) => controlValue,
    },
    terms: {
      Adapter: new LabeledInput({ type: "checkbox" }),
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
  const { form, fields, handleSubmit, update } = useTypedForm(accountForm);
  const [sent, setSent] = useState<Account>();
  return (
    <div className="story">
      <button onClick={() => form.controls.age.focusElement()}>Focus age</button>
      <form
        noValidate
        onSubmit={handleSubmit(setSent, () => setSent(undefined))}
      >
        <fields.email label="Email" />
        <fields.age label="Age (try 1e)" />
        <fields.plan
          legend="Plan"
          options={[
            { value: "basic", label: "Basic" },
            { value: "pro", label: "Pro" },
          ]}
        />
        <fields.password label="Password" />
        <fields.confirmPassword label="Repeat the password" />
        <fields.terms label="I accept the terms" />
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
export const SignUp: Story = {
  render: () => (
    <>
      <SignUpForm />
      <ExampleCode code={typedFormCodeOf("Account", "accountForm", "SignUpForm")} />
    </>
  ),
};

// ---- Lists

interface Contact {
  emails: string[];
  colors: string[];
}

const contactForm = defineForm<Contact>()({
  fields: {
    emails: {
      Adapter: new EmailList(),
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
      Adapter: new ReactFieldsetAdapter({ type: "checkbox" }),
      toPayload: ({ items }) =>
        items.filter((item) => item.checked).map((item) => String(item.key)),
      arrayRules: {
        minLength: { parameter: 2, message: "Choose two or more" },
      },
    },
  },
});

function ListsForm() {
  const { form, fields, handleSubmit, update } = useTypedForm(contactForm);
  const [nextKey, setNextKey] = useState(1);
  const addEmail = () => {
    update((current) => current.addItem("emails", nextKey));
    setNextKey(nextKey + 1);
  };
  return (
    <div className="story">
      <form noValidate onSubmit={handleSubmit(() => {})}>
        <fields.emails
          onRemove={(key) =>
            update((current) => current.removeItem("emails", key))
          }
        />
        <button type="button" onClick={addEmail}>
          Add an email
        </button>
        <fields.colors
          legend="Colors"
          options={[{ value: "red" }, { value: "green" }, { value: "blue" }]}
        />
        <button>Send</button>
      </form>
      <FormState form={form} />
    </div>
  );
}

/** A list whose items the app adds and removes, and a list of checkboxes that fills itself. */
export const Lists: Story = {
  render: () => (
    <>
      <ListsForm />
      <ExampleCode code={typedFormCodeOf("Contact", "contactForm", "ListsForm")} />
    </>
  ),
};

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
      Adapter: new LabeledInput({ type: "text" }),
      toPayload: ({ controlValue }) => controlValue,
      rules: { required: { parameter: true } },
    },
    country: {
      Adapter: new ReactSelectAdapter({ type: "select-one" }),
      toPayload: ({ controlValue }) => controlValue,
    },
    birthday: {
      Adapter: new LabeledInput({ type: "date" }),
      toPayload: ({ controlValue }) => controlValue,
      rules: { max: { parameter: "2026-12-31" } },
    },
    photos: {
      Adapter: new LabeledInput({ type: "file" }),
      toPayload: ({ controlValue }) => [...controlValue],
      rules: { accept: { parameter: "image/*", message: "Only images" } },
    },
  },
}).patchControlValue({ name: "Ada", country: "co", birthday: "1990-12-10" });

function SavedDataForm() {
  const { form, fields, update } = useTypedForm(profileForm);
  const [countries, setCountries] = useState<readonly string[]>([]);
  const [isSaving, setIsSaving] = useState(false);
  useEffect(() => {
    const timer = setTimeout(() => setCountries(["ar", "co", "es"]), 1000);
    return () => clearTimeout(timer);
  }, []);
  return (
    <div className="story">
      <form noValidate>
        <fields.name label="Name" disabled={isSaving} />
        <label>
          Country (its options take one second to load)
          <fields.country disabled={isSaving}>
            {countries.map((country) => (
              <option key={country}>{country}</option>
            ))}
          </fields.country>
        </label>
        <fields.birthday label="Birthday" disabled={isSaving} />
        <fields.photos label="Photos" multiple disabled={isSaving} />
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
export const SavedData: Story = {
  render: () => (
    <>
      <SavedDataForm />
      <ExampleCode code={typedFormCodeOf("Profile", "profileForm", "SavedDataForm")} />
    </>
  ),
};
