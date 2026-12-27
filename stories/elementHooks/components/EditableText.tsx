import { useEffect, useRef } from "react";
import { useTextInput } from "../../../src/index.js";
import type { FieldProp } from "./FieldProp.js";

export function EditableText({ field }: FieldProp) {
  const { elementProps, triggerProps, value, setValue } = useTextInput(field);
  const { type: _, disabled, ref, ...editable } = triggerProps;
  const textRef = useRef<HTMLSpanElement | null>(null);
  // React doesn't write in an editable tag. The spaces around an email aren't part of its value.
  useEffect(() => {
    const text = textRef.current;
    if (text && text.textContent?.trim() !== value.trim()) text.textContent = value;
  }, [value]);
  return (
    <>
      <input {...elementProps} />
      <span
        {...editable}
        ref={(text) => {
          textRef.current = text;
          ref(text);
        }}
        className="ds-editable"
        role="textbox"
        aria-label="Email"
        tabIndex={disabled ? undefined : 0}
        contentEditable={disabled ? false : "plaintext-only"}
        suppressContentEditableWarning
        onKeyDown={(event) => event.key === "Enter" && event.preventDefault()}
        onInput={(event) => setValue(event.currentTarget.textContent ?? "")}
      />{" "}
      <small>{value.length} letters</small>
    </>
  );
}
