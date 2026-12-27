import type { ReactNode } from "react";
import { useRadio } from "../../../src/index.js";
import type { FieldProp } from "./FieldProp.js";

export function Card({ field, children }: FieldProp & { readonly children: ReactNode }) {
  const { elementProps, triggerProps, checked, select } = useRadio(field);
  return (
    <>
      <input {...elementProps} />
      <button {...triggerProps} onClick={select}>
        {checked ? "●" : "○"} {children}
      </button>
    </>
  );
}
