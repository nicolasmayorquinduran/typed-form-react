import type { Meta, StoryObj } from "@storybook/react-vite";
import { QuickNotes } from "./components/QuickNotes.js";
import { named, PlainForm } from "./components/PlainForm.js";

const meta: Meta = { title: "Hooks/useTextarea" };
export default meta;

/** Buttons that write the text. */
export const QuickAnswers: StoryObj = {
  render: () => (
    <PlainForm codeOf="QuickNotes">
      <QuickNotes field={named("notes") as never} />
    </PlainForm>
  ),
};
