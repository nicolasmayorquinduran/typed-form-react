import type { Meta, StoryObj } from "@storybook/react-vite";
import { UploadButton } from "./components/UploadButton.js";
import { named, PlainForm } from "./components/PlainForm.js";

const meta: Meta = { title: "Hooks/useFileInput" };
export default meta;

/** A button that opens the window of the system. Files can be dropped too. */
export const Upload: StoryObj = {
  render: () => (
    <PlainForm codeOf="UploadButton">
      <UploadButton field={named("cv")} />
    </PlainForm>
  ),
};
