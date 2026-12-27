import { useState } from "react";
import { type SelectRenderContext, type SelectType, useSelect } from "../../../src/index.js";

export interface MenuUi {
  readonly label: string;
  readonly options: readonly string[];
}

export function Menu({ field, options, label }: MenuUi & { readonly field?: SelectRenderContext<SelectType>["props"] }) {
  const { elementProps, triggerProps, values, setValue, toggle } = useSelect(field);
  const [isOpen, setIsOpen] = useState(false);
  const choose = (option: string) => {
    if (elementProps.multiple) return toggle(option);
    setValue(option);
    setIsOpen(false);
  };
  return (
    // The trigger is the whole menu, so the field isn't touched while the person chooses.
    <div {...triggerProps} role="group" aria-label={label} tabIndex={-1}>
      <select {...elementProps}>
        {!elementProps.multiple && <option value="" />}
        {options.map((option) => (
          <option key={option}>{option}</option>
        ))}
      </select>
      <button type="button" aria-expanded={isOpen} onClick={() => setIsOpen(!isOpen)}>
        {label}: {values.filter(Boolean).join(", ") || "choose"}
      </button>
      {isOpen && (
        <ul className="ds-menu">
          {options.map((option) => (
            <li key={option}>
              <button type="button" aria-pressed={values.includes(option)} onClick={() => choose(option)}>
                {option}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
