# object-form-react

Typed forms for React, built on [object-form-model](https://github.com/nicolasmayorquinduran/object-form-model). The core holds the form's state, its rules and its payload; this package connects it with the elements of the page.

It isn't published yet: `object-form-model` is installed from its local folder, next to this one.

## Use

```tsx
import { defineForm, ElementKind, useTypedForm } from "@developing-out-of-curiosity-ts/object-form-react";

interface User { name: string; plan: string; emails: string[] }

// Once, outside the component: a form is immutable
const userForm = defineForm<User>()({
  fields: {
    name: { kind: ElementKind.Text, toPayload: ({ controlValue }) => controlValue, rules: { required: { parameter: true } } },
    plan: { kind: ElementKind.RadioGroup, toPayload: ({ controlValue }) => controlValue },
    emails: { kind: ElementKind.Email, array: true, toPayload: ({ items }) => items.map((item) => item.controlValue) },
  },
});

function UserForm() {
  const { form, register, update, handleSubmit } = useTypedForm(userForm);
  return (
    <form noValidate onSubmit={handleSubmit((user) => save(user))}>
      <input {...register("name")} />
      <input {...register("plan", "basic")} /> {/* a radio takes its option */}
      <input {...register("plan", "pro")} />
      {form.controls.emails.items.map(({ key }) => (
        <input key={key} {...register("emails", key)} /> // an item takes its key
      ))}
      <button type="button" onClick={() => update((form) => form.addItem("emails", crypto.randomUUID()))}>Add</button>
      <button>Save</button>
    </form>
  );
}
```

`useTypedForm(form)` returns:

| | |
|---|---|
| `form` | the current form: `controls`, `result`, `hasChanged`, `getPayload()`… See the core's README |
| `register(field, part?)` | the props of an element. `part` is the option of a radio, or the key of an item |
| `update(change)` | changes the form: `update((form) => form.reset())` |
| `handleSubmit(onValid, onInvalid?)` | the `onSubmit` of the form. With errors, it touches every field and focuses the first invalid one |

## Good to know

- **`noValidate`** goes on the `<form>`. Without it, the browser stops the submission and shows its own messages.
- **Initial values:** `useTypedForm(userForm.patchControlValue(savedUser))`. Like in `useState`, only the first one counts. For data that arrives later, call `update((form) => form.patchControlValue(savedUser))`.
- **Hidden fields** keep their value, a whole radio group included. If only the checked radio leaves, its value goes with it.
- **Disabled:** put `disabled` on the element. The form reads it.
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

After changing `object-form-model`, run `npm run build` in its folder: this package reads its `dist`.

## Structure

```
src/
  defineForm.ts     # createTypedForm with the DOM adapters
  domAdapters.ts    # How each element is read
  FormStore.ts      # The current form and its elements. No hooks: headless components can share it
  useTypedForm.ts   # The hook
  types.ts          # What register takes and returns
stories/
```
