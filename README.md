# typed-form-react

Typed forms for React, built on [typed-form](https://github.com/nicolasmayorquinduran/typed-form). The core holds the form's state, its rules and its payload; this package connects it with the elements of the page.

It isn't published yet. `typed-form` is, and it's installed from npm.

## Use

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

### Your own components

Extend an adapter and write its `render`. The refs, the events and how the element is read are already done:

```tsx
interface LabelUi { label: string }

class LabeledInput<Type extends InputType> extends ReactInputAdapter<Type, LabelUi> {
  override render({ props, control, ui }: InputRenderContext<Type, LabelUi>) {
    return <label>{ui.label}<input {...props} /></label>;
  }
}

// In the config: Adapter: new LabeledInput({ type: "email" })
// In the form:   <fields.email label="Email" />
```

| `render` receives | |
|---|---|
| `props` | goes on the element, `ref` included |
| `register(part)` | only in a fieldset, instead of `props`: the props of one element, by its option or its item's key |
| `control` | the state of the field. In a list, its `items` |
| `ui` | the props that the app writes in `<fields.email … />` |

An adapter is shared by every form that uses it, so it never keeps a value or an element.

`useTypedForm(form)` returns:

| | |
|---|---|
| `form` | the current form: `controls`, `result`, `hasChanged`, `getPayload()`… See the core's README |
| `fields` | one component per field, rendered by its adapter |
| `register(field, part?)` | for an element without a component: its props. `part` is the option of a radio, or the key of an item |
| `update(change)` | changes the form: `update((form) => form.reset())` |
| `handleSubmit(onValid, onInvalid?)` | the `onSubmit` of the form. With errors, it touches every field and focuses the first invalid one |

## Good to know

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
  createFields.ts   # The component of each field
  FormStore.ts      # The current form and its elements. No hooks: headless components can share it
  useTypedForm.ts   # The hook
  types.ts          # What register and fields take and return
stories/
```
