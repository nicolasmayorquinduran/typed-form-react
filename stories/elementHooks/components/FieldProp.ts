import type { InputElementProps } from "../../../src/index.js";

/** What `register` or an adapter gives. Without it, the component works in any form. */
export interface FieldProp {
  readonly field?: InputElementProps;
}
