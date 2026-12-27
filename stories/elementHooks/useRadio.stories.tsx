import type { Meta, StoryObj } from "@storybook/react-vite";
import { Card } from "./components/Card.js";
import { named, PlainForm } from "./components/PlainForm.js";

const meta: Meta = { title: "Hooks/useRadio" };
export default meta;

/** Each card is a radio. The arrows choose another one. */
export const Cards: StoryObj = {
  render: () => (
    <PlainForm codeOf="Card">
      <div role="radiogroup" aria-label="Plan">
        {["basic", "pro", "team"].map((plan) => (
          <Card key={plan} field={named("plan", { value: plan })}>
            {plan}
          </Card>
        ))}
      </div>
    </PlainForm>
  ),
};
