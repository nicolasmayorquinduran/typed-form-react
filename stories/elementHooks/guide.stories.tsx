import type { ReactNode } from "react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import {
  defineForm,
  type FieldsetRenderContext,
  type InputRenderContext,
  type InputType,
  ReactFieldsetAdapter,
  ReactInputAdapter,
  ReactSelectAdapter,
  ReactTextareaAdapter,
  type SelectRenderContext,
  type SelectType,
  type TextareaRenderContext,
  useTypedForm,
} from "../../src/index.js";
import { FormState } from "../FormState.js";
import { Card } from "./components/Card.js";
import { ColorPicker } from "./components/ColorPicker.js";
import { DateButton } from "./components/DateButton.js";
import { DatePicker } from "./components/DatePicker.js";
import { EditableText } from "./components/EditableText.js";
import type { FieldProp } from "./components/FieldProp.js";
import { Menu, type MenuUi } from "./components/Menu.js";
import { named, PlainForm } from "./components/PlainForm.js";
import { QuickNotes } from "./components/QuickNotes.js";
import { Stepper } from "./components/Stepper.js";
import { Switch } from "./components/Switch.js";
import { UploadButton } from "./components/UploadButton.js";

const meta: Meta = { title: "Guides/Element hooks" };
export default meta;

type Story = StoryObj;

/** The `onChange` of the form gets the native events. There is nothing of the library but the hooks. */
export const InAnyForm: Story = {
  render: () => (
    <PlainForm>
      <UploadButton field={named("cv")} />
      <p><Switch field={named("gift")} /></p>
      <DateButton field={named("day")} />
    </PlainForm>
  ),
};

/** The pickers of the browser can't change their look, so these are of the app. */
export const CustomPickers: Story = {
  render: () => (
    <PlainForm>
      <DatePicker field={named("day", { min: "2026-01-01", max: "2027-12-31" })} />
      <br />
      <ColorPicker field={named("color")} />
    </PlainForm>
  ),
};

// ---- With useTypedForm: each adapter only gives its props to the component

class CustomInput<Type extends InputType> extends ReactInputAdapter<Type, object> {
  constructor(type: Type, private readonly Component: (props: FieldProp) => ReactNode) {
    super({ type });
  }

  override render({ props }: InputRenderContext<Type, object>) {
    return <this.Component field={props} />;
  }
}

class NotesAdapter extends ReactTextareaAdapter<object> {
  override render({ props }: TextareaRenderContext<object>) {
    return <QuickNotes field={props} />;
  }
}

class PlanAdapter extends ReactFieldsetAdapter<"radio", { readonly options: readonly string[] }> {
  constructor() {
    super({ type: "radio" });
  }

  override render({ register, ui }: FieldsetRenderContext<"radio", { readonly options: readonly string[] }>) {
    return (
      <div role="radiogroup" aria-label="Plan">
        {ui.options.map((option) => (
          <Card key={option} field={register(option)}>
            {option}
          </Card>
        ))}
      </div>
    );
  }
}

class MenuAdapter<Type extends SelectType> extends ReactSelectAdapter<Type, MenuUi> {
  override render({ props, ui }: SelectRenderContext<Type, MenuUi>) {
    return <Menu field={props} {...ui} />;
  }
}

interface Order {
  email: string;
  notes: string;
  tickets: number;
  day: string;
  color: string;
  cv: string[];
  gift: boolean;
  plan: string;
  country: string;
  tags: string[];
}

const required = { required: { parameter: true } } as const;

const orderForm = defineForm<Order>()({
  fields: {
    email: { Adapter: new CustomInput("email", EditableText), toPayload: ({ controlValue }) => controlValue, rules: required },
    notes: { Adapter: new NotesAdapter(), toPayload: ({ controlValue }) => controlValue },
    tickets: {
      Adapter: new CustomInput("number", Stepper),
      toPayload: ({ controlValue }) => controlValue,
      rules: { ...required, min: { parameter: 1 }, max: { parameter: 4 } },
    },
    day: { Adapter: new CustomInput("date", DatePicker), toPayload: ({ controlValue }) => String(controlValue) },
    color: { Adapter: new CustomInput("color", ColorPicker), toPayload: ({ controlValue }) => controlValue },
    cv: {
      Adapter: new CustomInput("file", UploadButton),
      toPayload: ({ controlValue }) => controlValue.map((file) => file.name),
      rules: required,
    },
    gift: { Adapter: new CustomInput("checkbox", Switch), toPayload: ({ controlValue }) => controlValue },
    plan: { Adapter: new PlanAdapter(), toPayload: ({ controlValue }) => controlValue, rules: required },
    country: { Adapter: new MenuAdapter({ type: "select-one" }), toPayload: ({ controlValue }) => controlValue, rules: required },
    tags: { Adapter: new MenuAdapter({ type: "select-multiple" }), toPayload: ({ controlValue }) => [...controlValue] },
  },
});

function OrderForm() {
  const { form, fields, handleSubmit } = useTypedForm(orderForm);
  return (
    <div className="story">
      <form noValidate onSubmit={handleSubmit(() => {})}>
        <p><fields.email /></p>
        <fields.notes />
        <p><fields.day /></p>
        <fields.tickets />
        <p><fields.color /></p>
        <fields.cv />
        <p><fields.gift /></p>
        <fields.plan options={["basic", "pro"]} />
        <fields.country label="Country" options={["ar", "co", "es"]} />
        <fields.tags label="Tags" options={["new", "sale"]} />
        <button>Send</button>
      </form>
      <FormState form={form} />
    </div>
  );
}

/** Every hook, in the adapters of one form. */
export const WithTypedForm: Story = { render: () => <OrderForm /> };
