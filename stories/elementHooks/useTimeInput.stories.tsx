import type { Meta, StoryObj } from "@storybook/react-vite";
import { DateButton } from "./components/DateButton.js";
import { DatePicker } from "./components/DatePicker.js";
import { named, PlainForm } from "./components/PlainForm.js";

const meta: Meta = { title: "Hooks/useTimeInput" };
export default meta;

/** A button that opens the calendar of the browser. */
export const NativePicker: StoryObj = {
  render: () => (
    <PlainForm codeOf="DateButton">
      <DateButton field={named("day")} />
    </PlainForm>
  ),
};

/** A calendar of the app, with `setValue`. It only lets the person choose days of 2026 and 2027. */
export const CustomPicker: StoryObj = {
  render: () => (
    <PlainForm codeOf="DatePicker">
      <DatePicker field={named("day", { min: "2026-01-01", max: "2027-12-31" })} />
    </PlainForm>
  ),
};
