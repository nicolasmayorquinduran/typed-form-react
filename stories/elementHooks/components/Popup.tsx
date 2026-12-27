import { type ReactNode, useRef, useState } from "react";
import type { TriggerProps } from "../../../src/index.js";

interface PopupProps {
  readonly label: string;
  readonly triggerProps: TriggerProps;
  /** The native element. */
  readonly element: ReactNode;
  readonly button: ReactNode;
  readonly children: (close: () => void) => ReactNode;
}

/**
 * A button that opens a panel. Escape closes it, and so does leaving it. `triggerProps` goes on the whole, so the
 * field is only touched when the focus leaves all of it.
 */
export function Popup({ label, triggerProps, element, button, children }: PopupProps) {
  const [isOpen, setIsOpen] = useState(false);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const close = () => {
    // First, because the panel takes the focus with it when it leaves.
    buttonRef.current?.focus();
    setIsOpen(false);
  };
  const { type: _, disabled, ...container } = triggerProps;
  return (
    <div
      {...container}
      className="ds-popup"
      role="group"
      aria-label={label}
      tabIndex={-1}
      onBlur={(event) => {
        triggerProps.onBlur(event);
        if (!event.currentTarget.contains(event.relatedTarget)) setIsOpen(false);
      }}
      onKeyDown={(event) => {
        if (event.key === "Escape" && isOpen) close();
      }}
    >
      {element}
      <button ref={buttonRef} type="button" disabled={disabled} aria-expanded={isOpen} onClick={() => setIsOpen(!isOpen)}>
        {button}
      </button>
      {isOpen && <div className="ds-panel">{children(close)}</div>}
    </div>
  );
}
