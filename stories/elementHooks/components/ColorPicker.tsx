import { useColorInput } from "../../../src/index.js";
import type { FieldProp } from "./FieldProp.js";
import { Popup } from "./Popup.js";

const hues = [0, 30, 50, 130, 180, 215, 265, 320];
const palette = [80, 65, 50, 35].flatMap((lightness) => hues.map((hue) => toHex(hue, 75, lightness)));

export function ColorPicker({ field }: FieldProp) {
  const { elementProps, triggerProps, value, setValue } = useColorInput(field);
  return (
    <Popup
      label="Color"
      triggerProps={triggerProps}
      element={<input {...elementProps} />}
      button={
        <>
          <span className="ds-swatch" style={{ background: value }} /> {value}
        </>
      }
    >
      {(close) => (
        <div className="ds-palette">
          {palette.map((color) => (
            <button
              key={color}
              type="button"
              className="ds-swatch"
              aria-label={color}
              aria-pressed={color === value}
              style={{ background: color }}
              onClick={() => {
                setValue(color);
                close();
              }}
            />
          ))}
        </div>
      )}
    </Popup>
  );
}

/** A native color only takes this format: `"#ff0000"`. */
function toHex(hue: number, saturation: number, lightness: number): string {
  const l = lightness / 100;
  const a = (saturation / 100) * Math.min(l, 1 - l);
  const channel = (n: number) => {
    const k = (n + hue / 30) % 12;
    const amount = l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1));
    return Math.round(amount * 255).toString(16).padStart(2, "0");
  };
  return `#${channel(0)}${channel(8)}${channel(4)}`;
}
