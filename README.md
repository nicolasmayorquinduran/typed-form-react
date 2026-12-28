# typed-form-react

Tools to build forms in React with your own fields. There are two, and each one works without the other:

| | What it does | Use it when |
|---|---|---|
| [**Element hooks**](#element-hooks) | connect your own HTML with a hidden native element: `useFileInput`, `useCheckbox`, `useSelect`… | you want a custom field, in any `<form>` |
| [**Typed forms**](#typed-forms) | hold the values, the rules, the errors and the payload of a form: `defineForm`, `useTypedForm` | you want to manage a whole form, with its types inferred |

A field made with an element hook also works in a typed form: see [Both together](#both-together).

```bash
npm install @developing-out-of-curiosity-ts/typed-form-react
```

It needs React 18 or later. Typed forms are built on [typed-form](https://github.com/nicolasmayorquinduran/typed-form), which comes with it, and everything it exports is exported here too.

## Element hooks

Sometimes the native element does everything you need, except look like your design. These hooks keep it in the page, hidden, and let any other tag use it. What the person does in your HTML changes the native element, with its native events.

```tsx
import type { ComponentPropsWithRef } from "react";
import { useFileInput } from "@developing-out-of-curiosity-ts/typed-form-react";

function UploadButton({ field }: { field?: ComponentPropsWithRef<"input"> }) {
  const { elementProps, triggerProps, files, open } = useFileInput(field);
  return (
    <div>
      <input {...elementProps} />
      <button {...triggerProps} onClick={open}>{files[0]?.name ?? "Upload file"}</button>
    </div>
  );
}
```

It's a normal field of the form, so its `onChange` and `FormData` see it:

```tsx
<form onChange={(event) => console.log(new FormData(event.currentTarget).get("cv"))}>
  <UploadButton field={{ name: "cv", accept: ".pdf" }} />
</form>
```

| Hook | Native element | Value | Actions |
|---|---|---|---|
| `useTextInput` | `text`, `search`, `password`, `email`, `url`, `tel` | `value` | `setValue` |
| `useTextarea` | `<textarea>` | `value` | `setValue` |
| `useNumberInput` | `number`, `range` | `value`, or `null` | `setValue`, `stepUp`, `stepDown` |
| `useTimeInput` | `date`, `time`, `datetime-local`, `month`, `week` | `value` | `setValue`, `openPicker` |
| `useColorInput` | `color` | `value` | `setValue`, `openPicker` |
| `useFileInput` | `file` | `files` | `open`, `setFiles`, `clear` |
| `useCheckbox` | `checkbox` | `checked` | `toggle`, `setChecked` |
| `useRadio` | one `radio`: call it in the component of each option | `checked` | `select` |
| `useSelect` | `<select>`, also with `multiple` | `value`, `values` | `setValue`, `toggle` |

### Rules of the hooks

- **Render both.** `elementProps` goes on the native element, which is hidden, and `triggerProps` on what takes the focus. A `<select>` also needs its `<option>` elements.
- **`triggerProps` can go on a container** with `tabIndex={-1}`, for something with several buttons. Then the field isn't touched while the focus moves inside.
- **Write your `onClick` and your `role` after `triggerProps`.** If you need your own `onFocus` or `onBlur`, call the one in `triggerProps` too.
- **Use a `<button>` when you can.** Another tag needs its own `tabIndex` and its keys.
- **Pass the props in one prop**, like `field`. With React 18, a component doesn't receive a prop called `ref`.
- **The actions do what a person could do:** nothing if the element is disabled or read only, and no event if the value doesn't change.

The look of the browser's pickers can't change. To have your own calendar or palette, draw it and call `setValue` instead of `openPicker`.

The examples of each one are in Storybook, in **Hooks**. What to know about them, and how to write your own pickers, is in **Guides/Element hooks**.

### Both together

In a typed form, give the component what `register` returns, or the `props` of an [adapter](#your-own-components). The rules, the errors and the focus on the first invalid field work as with any other element.

```tsx
<UploadButton field={register("cv")} />
```

## Typed forms

You define the form once, with an adapter, a payload and rules for each field. The types of the values come from the adapters.

```tsx
import {
  defineForm, ReactFieldsetAdapter, ReactInputAdapter, useTypedForm,
} from "@developing-out-of-curiosity-ts/typed-form-react";

interface User { name: string; plan: string; colors: string[] }

// Once, outside the component: a form is immutable
const userForm = defineForm<User>()({
  fields: {
    name: {
      Adapter: new ReactInputAdapter({ type: "text" }),
      toPayload: ({ controlValue }) => controlValue, // a string: inferred from the adapter
      rules: { required: { parameter: true } },
    },
    plan: { Adapter: new ReactFieldsetAdapter({ type: "radio" }), toPayload: ({ controlValue }) => controlValue },
    colors: {
      Adapter: new ReactFieldsetAdapter({ type: "checkbox" }), // a list
      toPayload: ({ items }) => items.filter((item) => item.checked).map((item) => String(item.key)),
    },
  },
});

function UserForm() {
  const { fields, handleSubmit } = useTypedForm(userForm);
  return (
    <form noValidate onSubmit={handleSubmit((user) => save(user))}>
      <fields.name placeholder="Ada" />
      <fields.plan legend="Plan" options={[{ value: "basic" }, { value: "pro", label: "Pro" }]} />
      <fields.colors legend="Colors" options={[{ value: "red" }, { value: "green" }]} />
      <button>Save</button>
    </form>
  );
}
```

To use the components of your design system, see [Your own components](#your-own-components).

`useTypedForm(form)` returns:

| | |
|---|---|
| `form` | the current form: `controls`, `result`, `hasChanged`, `getPayload()`… See the core's README |
| `fields` | one component per field, rendered by its adapter |
| `register(field, part?)` | for an element without a component: its props. `part` is the option of a radio, or the key of an item |
| `update(change)` | changes the form: `update((form) => form.reset())` |
| `handleSubmit(onValid, onInvalid?)` | the `onSubmit` of the form. With errors, it touches every field and focuses the first invalid one |

### Your own components

An adapter connects a component with the form. You extend one and write its `render`: the refs, the events and how the element is read are already done. The same guide, with working examples and its limitations, is in Storybook: **Guides/Custom adapters**.

If you only want other HTML over a native element, an [element hook](#element-hooks) is enough: it also works inside of `render`.

#### Which one to extend

| Your component has | Extend | `type` | `controlValue` |
|---|---|---|---|
| one `<input>` | `ReactInputAdapter` | `"text"`, `"email"`, `"number"`, `"date"`, `"checkbox"`, `"file"`… | the one of its type |
| one `<textarea>` | `ReactTextareaAdapter` | none | `string` |
| one `<select>` | `ReactSelectAdapter` | `"select-one"` or `"select-multiple"` | `string` or a list of them |
| several radios | `ReactFieldsetAdapter` | `"radio"` | `string`: the chosen option |
| several checkboxes | `ReactFieldsetAdapter` | `"checkbox"` | a list, with one item per option |
| a list that grows | `ReactFieldsetAdapter` | the type of each item | a list |

#### What `render` receives

| | |
|---|---|
| `props` | goes on the element, `ref` included: value, events, `name`, `type`, the attributes of the rules and `aria-invalid` |
| `register(part)` | only in a fieldset, instead of `props`: the same for one element, by its option or its item's key |
| `control` | the state of the field: `controlValue`, `isTouched`, `validationState`… In a list, also its `items` |
| `ui` | the props that you write in `<fields.email … />` |
| `setValue(value)`, `target` | instead of `props`, for [a component without a native element](#a-component-without-a-native-element). Not in a fieldset |

#### An input, step by step

Say that your design system has a `TextField` that names its props in its own way: `inputRef`, `isDisabled` and `errorText`.

**1. Decide its `ui`**: what each form says when it shows the field.

```tsx
interface TextFieldUi { label: string; disabled?: boolean }
```

**2. Extend the adapter and translate the props.** With a generic `Type`, the same adapter works for every type of input.

```tsx
class TextFieldAdapter<Type extends InputType> extends ReactInputAdapter<Type, TextFieldUi> {
  override render({ props: { ref, ...props }, control, ui }: InputRenderContext<Type, TextFieldUi>) {
    return <TextField {...props} inputRef={ref} label={ui.label} isDisabled={ui.disabled} errorText={errorOf(control)} />;
  }
}
```

**3. Use it in the config.** The type decides the rules and the value.

```tsx
email: { Adapter: new TextFieldAdapter({ type: "email" }), toPayload: ({ controlValue }) => controlValue },
age: { Adapter: new TextFieldAdapter({ type: "number" }), toPayload: ({ controlValue }) => controlValue }, // a number
```

**4. Show it.** TypeScript asks for the props of `ui`.

```tsx
<fields.email label="Email" />
```

If a component only has one type, decide it in the constructor. Then the config is `new EmailField()`:

```tsx
class EmailField extends TextFieldAdapter<"email"> {
  constructor() { super({ type: "email" }); }
}
```

#### Showing the errors

`validationState` has the result of each rule. This gives the first message, once the person has left the field:

```tsx
function errorOf(control: { isTouched: boolean; validationState: ValidationsState<string> }) {
  const { errorsState, customErrors } = control.validationState;
  const errors = [...Object.values(errorsState), ...Object.values(customErrors)];
  return control.isTouched ? errors.find((error) => error?.result === ValidationResultEnum.Invalid)?.message : undefined;
}
```

#### Radios and checkboxes

Call `register` with the value of each option:

```tsx
interface CardsUi { legend: ReactNode; options: readonly FieldsetOption[] }

class CardsAdapter<Type extends "radio" | "checkbox"> extends ReactFieldsetAdapter<Type, CardsUi> {
  override render({ register, ui }: FieldsetRenderContext<Type, CardsUi>) {
    return (
      <fieldset>
        <legend>{ui.legend}</legend>
        {ui.options.map(({ value, label = value }) => (
          <label key={value}><input {...register(value)} /> {label}</label>
        ))}
      </fieldset>
    );
  }
}
```

The same adapter gives one value or a list:

```tsx
plan: { Adapter: new CardsAdapter({ type: "radio" }), toPayload: ({ controlValue }) => controlValue },
extras: {
  Adapter: new CardsAdapter({ type: "checkbox" }),
  toPayload: ({ items }) => items.filter((item) => item.checked).map((item) => String(item.key)),
  arrayRules: { maxLength: { parameter: 2 } },
},
```

#### A list that grows

**1. Render `control.items`**, and call `register` with the key of each one. An item has its own control, with its own errors.

```tsx
interface GuestsUi { onAdd: () => void; onRemove: (key: ItemKey) => void }

class GuestList extends ReactFieldsetAdapter<"email", GuestsUi> {
  constructor() { super({ type: "email" }); }

  override render({ register, control, ui }: FieldsetRenderContext<"email", GuestsUi>) {
    return (
      <fieldset>
        {control.items.map(({ key, control: guest }) => (
          <div key={key}>
            <input {...register(key)} /> {errorOf(guest)}
            <button type="button" onClick={() => ui.onRemove(key)}>Remove</button>
          </div>
        ))}
        <button type="button" onClick={ui.onAdd}>Add</button>
      </fieldset>
    );
  }
}
```

**2. Write the rules.** `rules` are for each item, and `arrayRules` for the list. `arrayRules` only count the items that have a value: an empty input doesn't count.

```tsx
guests: {
  Adapter: new GuestList(),
  toPayload: ({ items }) => items.map((item) => item.controlValue),
  rules: { type: { message: "That is not an email" } },
  arrayRules: { maxLength: { parameter: 3, message: "Three at most" } },
},
```

**3. Add and remove items with `update`.** The key identifies the item for as long as it exists, so don't use its position.

```tsx
<fields.guests
  onAdd={() => update((form) => form.addItem("guests", crypto.randomUUID()))}
  onRemove={(key) => update((form) => form.removeItem("guests", key))}
/>
```

To start with some items, use `patchControlValue`. `addItem` would count as a change:

```tsx
defineForm<Party>()({ /* … */ }).patchControlValue({ guests: [{ key: "first", controlValue: "" }] });
```

#### A component without a native element

Many selects, switches and date pickers have no `<input>` inside: they only call `onValueChange(value)`. Use `setValue` and `target` instead of `props`:

```tsx
interface DropdownUi { label: string; options: readonly string[]; disabled?: boolean }

class DropdownAdapter extends ReactSelectAdapter<"select-one", DropdownUi> {
  constructor() { super({ type: "select-one" }); }

  override render({ control, setValue, target, ui }: SelectRenderContext<"select-one", DropdownUi>) {
    return (
      <Dropdown value={control.controlValue} onValueChange={setValue} options={ui.options}>
        <button type="button" aria-label={ui.label} disabled={ui.disabled} {...target}>{control.controlValue || "Choose one"}</button>
      </Dropdown>
    );
  }
}
```

- **`target` goes on the element that takes the focus.** The form focuses it when the field is the first invalid one, and reads its `disabled`. A ref that is an object with `focus` works too. Without `target`, a select stays `Invalid`.
- **Choose the adapter by the value**, not by how the component looks:

| The value is | Extend | `type` |
|---|---|---|
| a text, or a date such as `"2026-05-04"` | `ReactInputAdapter` | `"text"`, `"date"`… |
| a number | `ReactInputAdapter` | `"number"` |
| `true` or `false` | `ReactInputAdapter` | `"checkbox"` |
| one option, also in a group that looks like radios | `ReactSelectAdapter` | `"select-one"` |
| several options | `ReactSelectAdapter` | `"select-multiple"` |

- **Any value counts as an option**: the component decides which ones can be chosen.

#### Rules of the adapters

- **Put `props` on the real element** (or `target`, if there is none), `ref` included. Without the `ref`, the form can't read the element or focus it.
- **Create the adapter once, in the config.** Every form that uses it shares it, so it never keeps a value or an element.
- **If you need your own `onBlur` or `onChange`**, call the one in `props` too.

### Good to know

- **`noValidate`** goes on the `<form>`. Without it, the browser stops the submission and shows its own messages.
- **Initial values:** `useTypedForm(userForm.patchControlValue(savedUser))`. Like in `useState`, only the first one counts. For data that arrives later, call `update((form) => form.patchControlValue(savedUser))`.
- **Hidden fields** keep their value, a whole radio group included. If only the checked radio leaves, its value goes with it.
- **Disabled:** put `disabled` on the element, or pass it in `ui`. The form reads it.
- **The `type` of an adapter is fixed.** It decides the rules and the value of the field, so an input can't change from `password` to `text`.
- **Leave space for the errors.** Fields are touched on blur. If a message that appears then moves the page, the click that caused the blur can miss its button.
- **Your own handlers** go in the element after `register`, and replace the ones it gives. Call both: `onBlur={(event) => { props.onBlur(event); … }}`.
- **`register` in a component of yours:** pass the props on to the real element, `ref` included.
- **Options that load later:** the saved option is kept, and it's `Invalid` until it arrives.
- **Files:** a browser never shows files set by code, but the form keeps them.

## Develop

| | |
|---|---|
| `npm run storybook` | tries the forms in the browser |
| `npm test` | tests, on real forms |
| `npm run build` | the package, in `dist` |

To try changes of `typed-form` before they are published, run `npm run build` in its folder and `npm link ../object-form-model` here. `npm install` goes back to the published version.

## Structure

```
src/
  adapters.tsx      # The adapter of each element: how it's rendered, read and focused
  elementHooks/     # The hooks for custom HTML over a native element, one per file, and what they share
  createFields.ts   # The component of each field
  props.ts          # The props of an element, from its connection in the core's FormStore
  useTypedForm.ts   # The hook
  types.ts          # What register and fields take and return
stories/
```

## License

MIT
