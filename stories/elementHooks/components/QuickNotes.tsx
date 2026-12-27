import { type TextareaRenderContext, useTextarea } from "../../../src/index.js";

export function QuickNotes({ field }: { readonly field?: TextareaRenderContext["props"] }) {
  const { elementProps, triggerProps, value, setValue } = useTextarea(field);
  return (
    <div {...triggerProps} role="group" aria-label="Notes" tabIndex={-1}>
      <textarea {...elementProps} />
      {["Ring the bell", "Leave it at the door"].map((note) => (
        <button key={note} type="button" aria-pressed={value === note} onClick={() => setValue(note)}>
          {note}
        </button>
      ))}
    </div>
  );
}
