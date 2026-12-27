import { type ReactNode, useState } from "react";
import type { InputElementProps } from "../../../src/index.js";
import { ExampleCode } from "../../ExampleCode.js";
import { filesOf } from "../../codeOf.js";
import "../../stories.css";

interface PlainFormProps {
  readonly children: ReactNode;
  /** The component whose code is shown below, with the ones that it uses. */
  readonly codeOf?: string;
}

/** A form without the library. It shows the native events that its `onChange` gets. */
export function PlainForm({ children, codeOf }: PlainFormProps) {
  const [events, setEvents] = useState<readonly string[]>([]);
  return (
    <>
      <div className="story">
        <form
          onReset={() => setEvents([])}
          onChange={({ target }) => {
            const input = target as unknown as HTMLInputElement;
            setEvents((before) => [...before, `${input.name} (${input.type}): ${shownValue(input)}`]);
          }}
        >
          {children}
          <p>
            <button type="reset">Reset</button>
          </p>
        </form>
        <pre data-testid="events">{events.join("\n") || "The events of the form"}</pre>
      </div>
      {codeOf !== undefined && <ExampleCode code={filesOf(codeOf)} />}
    </>
  );
}

/** The `value` of a native checkbox is always "on": what changes is `checked`. The one of a file is a false path. */
function shownValue(input: HTMLInputElement): string {
  const { type, value, checked, files } = input;
  if (type === "checkbox") return String(checked);
  if (type === "select-multiple") return Array.from((input as unknown as HTMLSelectElement).selectedOptions, (option) => option.value).join(", ") || "nothing";
  return type === "file" ? Array.from(files ?? [], (file) => file.name).join(", ") || "no file" : value;
}

/** The props of a field that only has a name. */
export const named = (name: string, attributes: object = {}) => ({ name, ...attributes }) as InputElementProps;
