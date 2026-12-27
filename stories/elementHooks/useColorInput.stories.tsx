import type { Meta, StoryObj } from "@storybook/react-vite";
import { ColorButton } from "./components/ColorButton.js";
import { ColorPicker } from "./components/ColorPicker.js";
import { named, PlainForm } from "./components/PlainForm.js";

const meta: Meta = { title: "Hooks/useColorInput" };
export default meta;

/** A button that opens the picker of the browser, and two colors to choose directly. */
export const NativePicker: StoryObj = {
  render: () => (
    <PlainForm codeOf="ColorButton">
      <ColorButton field={named("color")} />
    </PlainForm>
  ),
};

/** A palette of the app, with `setValue`. */
export const CustomPicker: StoryObj = {
  render: () => (
    <PlainForm codeOf="ColorPicker">
      <ColorPicker field={named("color")} />
    </PlainForm>
  ),
};
