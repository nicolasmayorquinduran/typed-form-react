import type { Meta, StoryObj } from "@storybook/react-vite";
import { Stepper } from "./components/Stepper.js";
import { named, PlainForm } from "./components/PlainForm.js";

const meta: Meta = { title: "Hooks/useNumberInput" };
export default meta;

/** They follow the `min`, the `max` and the `step` of the native element. */
export const Buttons: StoryObj = {
  render: () => (
    <PlainForm codeOf="Stepper">
      <Stepper field={named("tickets", { min: 0, max: 10, step: 2 })} />
    </PlainForm>
  ),
};
