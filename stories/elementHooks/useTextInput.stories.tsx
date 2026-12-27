import type { Meta, StoryObj } from "@storybook/react-vite";
import { EditableText } from "./components/EditableText.js";
import { named, PlainForm } from "./components/PlainForm.js";

const meta: Meta = { title: "Hooks/useTextInput" };
export default meta;

/** A tag that the person can write in. */
export const Editable: StoryObj = {
  render: () => (
    <PlainForm codeOf="EditableText">
      <EditableText field={named("email", { type: "email" })} />
    </PlainForm>
  ),
};
