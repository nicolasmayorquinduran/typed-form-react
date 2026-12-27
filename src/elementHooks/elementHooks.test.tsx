import { type ReactNode, StrictMode } from "react";
import { act, cleanup, render, screen } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  defineForm,
  type FieldsetRenderContext,
  type InputRenderContext,
  type InputType,
  ReactFieldsetAdapter,
  ReactInputAdapter,
  ReactSelectAdapter,
  ReactTextareaAdapter,
  type SelectRenderContext,
  type SelectType,
  type TextareaRenderContext,
  useCheckbox,
  useColorInput,
  useFileInput,
  useNumberInput,
  useRadio,
  useSelect,
  useTextarea,
  useTextInput,
  useTimeInput,
  useTypedForm,
} from "../index.js";

// Custom HTML in the place of a native element, which is there but isn't seen.

type FieldOf<Hook extends (props?: never) => unknown> = { readonly field?: Parameters<Hook>[0] };

function Text({ field }: FieldOf<typeof useTextInput>) {
  const { elementProps, triggerProps, value, setValue } = useTextInput(field);
  return <><input {...elementProps} /><button {...triggerProps} onClick={() => setValue("ada@work.com")}>text:{value}</button></>;
}
function Area({ field }: FieldOf<typeof useTextarea>) {
  const { elementProps, triggerProps, value, setValue } = useTextarea(field);
  return <><textarea {...elementProps} /><button {...triggerProps} onClick={() => setValue("hello")}>area:{value}</button></>;
}
function Counter({ field }: FieldOf<typeof useNumberInput>) {
  const { elementProps, triggerProps, value, setValue, stepUp, stepDown } = useNumberInput(field);
  return (
    <div {...triggerProps} role="group" aria-label="count" tabIndex={-1}>
      <input {...elementProps} />
      <button type="button" onClick={stepDown}>less</button>
      <output>count:{String(value)}</output>
      <button type="button" onClick={stepUp}>more</button>
      <button type="button" onClick={() => setValue(null)}>none</button>
    </div>
  );
}
function Day({ field }: FieldOf<typeof useTimeInput>) {
  const { elementProps, triggerProps, value, setValue, openPicker } = useTimeInput(field);
  return <><input {...elementProps} /><button {...triggerProps} onClick={() => setValue("2026-05-04")}>day:{value}</button><i onClick={openPicker}>calendar</i></>;
}
function Color({ field }: FieldOf<typeof useColorInput>) {
  const { elementProps, triggerProps, value, setValue } = useColorInput(field);
  return <><input {...elementProps} /><button {...triggerProps} onClick={() => setValue("#ff0000")}>color:{value}</button></>;
}
function Upload({ field }: FieldOf<typeof useFileInput>) {
  const { elementProps, triggerProps, files, open, setFiles, clear } = useFileInput(field);
  return (
    <>
      <input data-testid="file" {...elementProps} />
      <button {...triggerProps} onClick={open}>files:{files.map((file) => file.name).join()}</button>
      <i onClick={() => setFiles([new File(["a"], "a.pdf"), new File(["b"], "b.pdf")])}>drop</i>
      <i onClick={clear}>clear files</i>
    </>
  );
}
function Switch({ field }: FieldOf<typeof useCheckbox>) {
  const { elementProps, triggerProps, setChecked, toggle } = useCheckbox(field);
  return <><input {...elementProps} /><button {...triggerProps} role="switch" onClick={toggle}>gift</button><i onClick={() => setChecked(true)}>turn on</i></>;
}
function Option({ field, label }: FieldOf<typeof useRadio> & { readonly label: string }) {
  const { elementProps, triggerProps, select } = useRadio(field);
  return <><input {...elementProps} /><button {...triggerProps} onClick={select}>{label}</button></>;
}
function Menu({ field, name }: FieldOf<typeof useSelect> & { readonly name: string }) {
  const { elementProps, triggerProps, values, setValue, toggle } = useSelect(field);
  return (
    <>
      <select {...elementProps}><option value="" /><option>co</option><option>es</option><option disabled>xx</option></select>
      <button {...triggerProps}>{name}:{values.join()}</button>
      {["co", "es", "xx", "nowhere"].map((option) => (
        <i key={option} onClick={() => (field?.multiple ? toggle(option) : setValue(option))}>{name} {option}</i>
      ))}
    </>
  );
}

const click = (text: string) => userEvent.click(screen.getByText(text));
const press = (name: string | RegExp) => userEvent.click(screen.getByRole("button", { name }));
const modes = [["normal", ({ children }: { children: ReactNode }) => children], ["StrictMode", StrictMode]] as const;

// jsdom can't create a `FileList`: the real one is checked in a browser
beforeEach(() => {
  vi.stubGlobal("DataTransfer", class {
    files: File[] = [];
    items = { add: (file: File) => this.files.push(file) };
  });
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});
function letFilesBeSet() {
  const file = screen.getByTestId<HTMLInputElement>("file");
  Object.defineProperty(file, "files", { writable: true, configurable: true, value: [] });
}

describe.each(modes)("element hooks in a form without the library (%s)", (_, wrapper) => {
  it("the form gets the native events, once for each change", async () => {
    const seen: string[] = [];
    render(
      <form onChange={({ target }) => seen.push((target as unknown as HTMLInputElement).type)}>
        <Text /><Area /><Counter /><Day /><Color /><Upload /><Switch />
        <Option label="basic" field={{ name: "plan", value: "basic" }} /><Menu name="one" /><Menu name="many" field={{ multiple: true }} />
      </form>,
      { wrapper },
    );
    letFilesBeSet();
    await press("text:");
    await press("area:");
    await click("more");
    await press("day:");
    await press("color:#000000");
    await click("drop");
    await click("gift");
    await click("basic");
    await click("one co");
    await click("many es");
    expect(seen).toEqual(["text", "textarea", "number", "date", "color", "file", "checkbox", "radio", "select-one", "select-multiple"]);
    // And the hook has the value
    for (const text of ["text:ada@work.com", "area:hello", "count:1", "day:2026-05-04", "color:#ff0000", "files:a.pdf", "one:co", "many:es"]) screen.getByText(text);
    expect(screen.getByRole("switch").getAttribute("aria-checked")).toBe("true");
    // The same value again isn't a change
    await press(/^text:/);
    await click("turn on");
    await click("one co");
    expect(seen).toHaveLength(10);
  });

  it("the native reset empties them", async () => {
    render(<form><Text field={{ defaultValue: "first" }} /><Switch /><button type="reset">reset</button></form>, { wrapper });
    screen.getByText("text:first");
    await press(/^text:/);
    await click("gift");
    await click("reset");
    await screen.findByText("text:first");
    expect(screen.getByRole("switch").getAttribute("aria-checked")).toBe("false");
  });

  it("choosing a radio leaves the others, and the arrows go around the ones that can be chosen", async () => {
    render(<form>{["a", "b", "c"].map((value) => <Option key={value} label={value} field={{ name: "plan", value, disabled: value === "b" }} />)}</form>, { wrapper });
    const chosen = () => screen.getAllByRole("radio").filter((radio) => radio.getAttribute("aria-checked") === "true").map((radio) => radio.textContent);
    await click("a");
    expect(chosen()).toEqual(["a"]);
    await userEvent.keyboard("{ArrowDown}");
    expect(chosen()).toEqual(["c"]);
    expect(document.activeElement?.textContent).toBe("c");
    await userEvent.keyboard("{ArrowRight}");
    expect(chosen()).toEqual(["a"]);
    await userEvent.keyboard("{ArrowLeft}");
    expect(chosen()).toEqual(["c"]);
  });

  it("the ref of the app gets the element, and loses it", () => {
    const ref = { current: null as HTMLInputElement | null };
    const { unmount } = render(<Text field={{ ref }} />, { wrapper });
    expect(ref.current?.tagName).toBe("INPUT");
    unmount();
    expect(ref.current).toBeNull();
  });
});

describe("what a person can't do in the native element", () => {
  it("disabled, by itself or by its fieldset, and read only", async () => {
    const onChange = vi.fn();
    render(<form onChange={onChange}><fieldset disabled><Color /><Switch /></fieldset><Text field={{ readOnly: true }} /><Day field={{ disabled: true }} /></form>);
    act(() => screen.getByText("turn on").click());
    await press("text:");
    expect(screen.getByText<HTMLButtonElement>("day:").disabled).toBe(true);
    act(() => screen.getByText("calendar").click());
    expect(onChange).not.toHaveBeenCalled();
  });

  it("options that are disabled or aren't there", async () => {
    render(<><Menu name="one" /><Menu name="many" field={{ multiple: true, defaultValue: ["es"] }} /></>);
    await click("one co");
    await click("one xx");
    await click("one nowhere");
    screen.getByText("one:co");
    await click("many co");
    await click("many xx");
    screen.getByText("many:co,es");
    await click("many es");
    screen.getByText("many:co");
  });

  it("steps follow step, min and max, also with any", async () => {
    const { rerender } = render(<Counter key="1" field={{ min: 0, max: 5, step: 2, defaultValue: 2 }} />);
    await click("more");
    await click("more");
    screen.getByText("count:4");
    await click("none");
    screen.getByText("count:null");
    rerender(<Counter key="2" field={{ max: 2, step: "any", defaultValue: 0.5 }} />);
    await click("more");
    screen.getByText("count:1.5");
    await click("more");
    screen.getByText("count:2");
  });

  it("open calls the native window or picker", async () => {
    const showPicker = vi.fn();
    Object.defineProperty(HTMLInputElement.prototype, "showPicker", { value: showPicker, configurable: true });
    const nativeClick = vi.spyOn(HTMLInputElement.prototype, "click");
    render(<><Day /><Upload /></>);
    await click("calendar");
    expect(showPicker).toHaveBeenCalledOnce();
    await press("files:");
    expect(nativeClick).toHaveBeenCalledOnce();
    nativeClick.mockRestore();
    delete (HTMLInputElement.prototype as { showPicker?: unknown }).showPicker;
  });
});

// ---- With the library

class Input<Type extends InputType> extends ReactInputAdapter<Type, object> {
  constructor(type: Type, private readonly Component: (props: { readonly field: InputRenderContext<Type>["props"] }) => ReactNode) {
    super({ type });
  }
  override render({ props }: InputRenderContext<Type, object>) {
    return <this.Component field={props} />;
  }
}
class AreaAdapter extends ReactTextareaAdapter<object> {
  override render({ props }: TextareaRenderContext<object>) {
    return <Area field={props} />;
  }
}
class MenuAdapter<Type extends SelectType> extends ReactSelectAdapter<Type, { readonly name: string }> {
  override render({ props, ui }: SelectRenderContext<Type, { readonly name: string }>) {
    return <Menu name={ui.name} field={props} />;
  }
}
class PlanAdapter extends ReactFieldsetAdapter<"radio", object> {
  override render({ register }: FieldsetRenderContext<"radio", object>) {
    return ["basic", "pro"].map((value) => <Option key={value} label={value} field={register(value)} />);
  }
}

interface Order {
  email: string;
  notes: string;
  count: number;
  day: string;
  color: string;
  cv: File[];
  gift: boolean;
  plan: string;
  country: string;
  tags: string[];
}
const required = { required: { parameter: true } } as const;

const orderForm = defineForm<Order>()({
  fields: {
    email: { Adapter: new Input("email", Text), toPayload: ({ controlValue }) => controlValue },
    notes: { Adapter: new AreaAdapter(), toPayload: ({ controlValue }) => controlValue },
    count: { Adapter: new Input("number", Counter), toPayload: ({ controlValue }) => controlValue, rules: required },
    day: { Adapter: new Input("date", Day), toPayload: ({ controlValue }) => String(controlValue) },
    color: { Adapter: new Input("color", Color), toPayload: ({ controlValue }) => controlValue },
    cv: { Adapter: new Input("file", Upload), toPayload: ({ controlValue }) => [...controlValue], rules: required },
    gift: { Adapter: new Input("checkbox", Switch), toPayload: ({ controlValue }) => controlValue },
    plan: { Adapter: new PlanAdapter({ type: "radio" }), toPayload: ({ controlValue }) => controlValue },
    country: { Adapter: new MenuAdapter({ type: "select-one" }), toPayload: ({ controlValue }) => controlValue },
    tags: { Adapter: new MenuAdapter({ type: "select-multiple" }), toPayload: ({ controlValue }) => [...controlValue] },
  },
});

function OrderForm({ onSave = () => {} }: { readonly onSave?: (order: Order) => void }) {
  const { fields, handleSubmit, update } = useTypedForm(orderForm);
  return (
    <form noValidate onSubmit={handleSubmit(onSave)}>
      <fields.email /><fields.notes /><fields.count /><fields.day /><fields.color /><fields.cv /><fields.gift /><fields.plan />
      <fields.country name="one" /><fields.tags name="many" />
      <button>Save</button>
      <button type="button" onClick={() => update((form) => form.reset())}>Start again</button>
    </form>
  );
}

describe.each(modes)("element hooks with useTypedForm (%s)", (_, wrapper) => {
  it("the payload has every value, and reset empties them", async () => {
    const onSave = vi.fn();
    render(<OrderForm onSave={onSave} />, { wrapper });
    await press("text:");
    await press("area:");
    await click("more");
    await press("day:");
    await press(/^color:/);
    await userEvent.upload(screen.getByTestId("file"), new File(["x"], "cv.pdf"));
    await click("gift");
    await click("pro");
    await click("one co");
    await click("many co");
    await click("many es");
    await click("Save");
    expect(onSave).toHaveBeenCalledOnce();
    const order = onSave.mock.calls[0]![0] as Order;
    expect(order).toMatchObject({ email: "ada@work.com", notes: "hello", count: 1, color: "#ff0000", gift: true, plan: "pro", country: "co", tags: ["co", "es"] });
    expect(order.cv[0]?.name).toBe("cv.pdf");
    screen.getByText("files:cv.pdf");

    await click("Start again");
    for (const text of ["text:", "area:", "count:null", "day:", "files:", "one:", "many:"]) screen.getByText(text);
    expect(screen.getByRole("switch").getAttribute("aria-checked")).toBe("false");
  });

  it("without a valid value, the trigger takes the focus and says it's invalid", async () => {
    render(<OrderForm />, { wrapper });
    await click("Save");
    const group = screen.getByRole("group", { name: "count" });
    expect(document.activeElement).toBe(group);
    expect(group.getAttribute("aria-invalid")).toBe("true");
  });

  it("the field is touched when the focus leaves the trigger, not when it moves inside or arrives by code", async () => {
    render(<OrderForm />, { wrapper });
    const group = screen.getByRole("group", { name: "count" });
    act(() => group.querySelector("input")!.focus());
    expect(document.activeElement).toBe(group);
    act(() => screen.getByText("less").focus());
    act(() => screen.getByText("none").focus());
    expect(group.getAttribute("aria-invalid")).toBeNull();
    act(() => screen.getByText("gift").focus());
    expect(group.getAttribute("aria-invalid")).toBe("true");
  });
});
