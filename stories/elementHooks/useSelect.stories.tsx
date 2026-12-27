import type { Meta, StoryObj } from "@storybook/react-vite";
import { Menu } from "./components/Menu.js";
import { named, PlainForm } from "./components/PlainForm.js";

const meta: Meta = { title: "Hooks/useSelect" };
export default meta;

/** A menu to choose one option. */
export const One: StoryObj = {
  render: () => (
    <PlainForm codeOf="Menu">
      <Menu field={named("country") as never} label="Country" options={["ar", "co", "es"]} />
    </PlainForm>
  ),
};

/** With `multiple`, each option is added or taken away. */
export const Several: StoryObj = {
  render: () => (
    <PlainForm codeOf="Menu">
      <Menu field={named("tags", { multiple: true }) as never} label="Tags" options={["new", "sale", "gift"]} />
    </PlainForm>
  ),
};
