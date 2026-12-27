import type { Meta, StoryObj } from "@storybook/react-vite";
import { Switch } from "./components/Switch.js";
import { named, PlainForm } from "./components/PlainForm.js";

const meta: Meta = { title: "Hooks/useCheckbox" };
export default meta;

/** A checkbox that looks like a switch. */
export const AsSwitch: StoryObj = {
  render: () => (
    <PlainForm codeOf="Switch">
      <Switch field={named("gift")} />
    </PlainForm>
  ),
};
