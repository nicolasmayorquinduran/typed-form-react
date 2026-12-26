import {
  type AnyComponentAdapter,
  ElementKind,
  FormArrayControl,
  type FormControl,
  type ItemKey,
  type ItemKind,
  ValidationResultEnum,
} from "@developing-out-of-curiosity-ts/typed-form";
import { CustomTarget } from "./CustomTarget.js";
import type { DomElement, Focusable, TargetProps } from "./types.js";

/** A form as the store uses it inside. Each field's types are only known outside, in `useTypedForm`. */
interface AnyForm {
  readonly controls: Readonly<Record<string, AnyControl>>;
  adapterOf(field: string): AnyComponentAdapter;
  updateField(field: string, element: DomElement, ...key: KeyArg): this;
  removeElement(field: string, target?: DomElement | ItemKey): this;
  markFocused(field: string, ...key: KeyArg): this;
  markBlurred(field: string, ...key: KeyArg): this;
  setControlValue(values: Readonly<Record<string, unknown>>): this;
}

/** The key of an item, only for a list. */
type KeyArg = [key: ItemKey] | [];

type AnyControl = FormControl<ElementKind> | FormArrayControl<ItemKind>;

/** One element of the page: its field and, when the field has several elements, which one it is. */
interface Registration {
  readonly field: string;
  /** The item's key in a list, or the option's value in a radio group. */
  readonly part: ItemKey | undefined;
  readonly handlers: Handlers;
  /** The same, for a component without a native element. */
  readonly custom: CustomHandlers;
  element: DomElement | CustomTarget | undefined;
}

interface Handlers {
  readonly ref: (element: DomElement | null) => void;
  readonly onChange: (event: { readonly currentTarget: DomElement }) => void;
  readonly onFocus: () => void;
  readonly onBlur: () => void;
}

interface CustomHandlers {
  readonly ref: TargetProps["ref"];
  readonly setValue: (value: unknown) => void;
}

/**
 * Holds the current form outside React, so an event always changes the latest one. React reads it with
 * `useSyncExternalStore`. It knows nothing about hooks or components.
 */
export class FormStore<Form extends object> {
  private readonly listeners = new Set<() => void>();
  private readonly registrations = new Map<string, Registration>();
  /** Radios that left the page, until it's known whether the rest of their group left too. */
  private readonly detachedRadios = new Map<Registration, DomElement>();

  constructor(private form: Form) {}

  readonly getForm = (): Form => this.form;

  readonly subscribe = (listener: () => void): (() => void) => {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  };

  /** Replaces the form with the one that `change` returns. */
  readonly update = (change: (form: Form) => Form): void => {
    const next = change(this.form);
    if (next === this.form) return;
    this.form = next;
    this.listeners.forEach((listener) => listener());
  };

  get names(): readonly string[] {
    return Object.keys(this.anyForm.controls);
  }

  controlOf(field: string): AnyControl {
    return this.anyForm.controls[field] as AnyControl;
  }

  adapterOf(field: string): AnyComponentAdapter {
    return this.anyForm.adapterOf(field);
  }

  /** The props of an element. The handlers are always the same ones, so React doesn't attach the element again. */
  propsOf(field: string, part?: ItemKey): Handlers & Readonly<Record<string, unknown>> {
    const { handlers } = this.registrationOf(field, part);
    const control = this.controlOf(field);
    const own = controlIn(this.anyForm, field, part);
    return {
      ...(own?.attributes ?? { name: control.name, ...typeOf(control.kind) }),
      ...valueProps(control.kind, own, part),
      ...handlers,
      "aria-invalid": isInvalid(own),
    };
  }

  /** What a component without a native element uses instead of `propsOf`. */
  customOf(field: string): { readonly setValue: CustomHandlers["setValue"]; readonly target: TargetProps } {
    const { custom, handlers } = this.registrationOf(field, undefined);
    const { onFocus, onBlur } = handlers;
    const own = controlIn(this.anyForm, field, undefined);
    return { setValue: custom.setValue, target: { ref: custom.ref, onFocus, onBlur, "aria-invalid": isInvalid(own) } };
  }

  /**
   * Reads every element again after React renders. That is how the form knows that the app disabled one, or changed
   * the options of a select.
   */
  readonly sync = (): void => {
    this.removeDetachedRadios();
    this.readAgain([...this.registrations.values()]);
  };

  /** The same for one field, when only its component renders. The radios that left wait for `detachRadio`. */
  readonly syncField = (field: string): void => {
    this.readAgain([...this.registrations.values()].filter((registration) => registration.field === field));
  };

  private readAgain(registrations: readonly Registration[]): void {
    this.change((form) =>
      registrations.reduce((current, registration) => {
        const { field, part, element } = registration;
        const control = controlIn(current, field, part);
        // Without a control, the item was removed and its element is about to be unmounted.
        if (element === undefined || control === undefined) return current;
        if (element instanceof CustomTarget) return readElement(current, registration, element);
        clearLeftovers(element, control);
        if (!canShow(element, control) && element.disabled === control.isDisabled) return current;
        return readElement(current, registration, element);
      }, form),
    );
  }

  /** React detaches a hidden group one radio at a time. Only when all of them leave does the group keep its value. */
  private detachRadio(registration: Registration, element: DomElement): void {
    const { field } = registration;
    this.detachedRadios.set(registration, element);
    const group = [...this.registrations.values()].filter((radio) => radio.field === field);
    if (group.some((radio) => radio.element !== undefined)) {
      // `sync` does it after this render. If only a child component rendered, there is no `sync`.
      queueMicrotask(this.removeDetachedRadios);
      return;
    }
    group.forEach((radio) => this.detachedRadios.delete(radio));
    this.change((form) => form.removeElement(field));
  }

  /** The options of the radios that left while others of their group stayed. */
  private readonly removeDetachedRadios = (): void => {
    const detached = [...this.detachedRadios];
    this.detachedRadios.clear();
    this.change((form) => detached.reduce((current, [{ field }, element]) => current.removeElement(field, element), form));
  };

  private get anyForm(): AnyForm {
    return this.form as unknown as AnyForm;
  }

  private change(change: (form: AnyForm) => AnyForm): void {
    this.update((form) => change(form as unknown as AnyForm) as unknown as Form);
  }

  private registrationOf(field: string, part: ItemKey | undefined): Registration {
    const id = JSON.stringify([field, part]);
    const existing = this.registrations.get(id);
    if (existing) return existing;

    const key = keyArg(this.controlOf(field), part);
    const registration: Registration = {
      field,
      part,
      element: undefined,
      handlers: {
        ref: (element) => {
          const previous = registration.element;
          registration.element = element ?? undefined;
          if (element !== null) {
            this.detachedRadios.delete(registration);
            this.change((form) => readElement(form, registration, element));
          } else if (previous instanceof HTMLInputElement && previous.type === "radio") this.detachRadio(registration, previous);
          else this.change((form) => form.removeElement(field, ...key));
        },
        onChange: ({ currentTarget }) => this.change((form) => form.updateField(field, currentTarget, ...key)),
        onFocus: () => this.change((form) => form.markFocused(field, ...key)),
        onBlur: () => this.change((form) => form.markBlurred(field, ...key)),
      },
      custom: {
        ref: (target: Focusable | null) => {
          const element = target === null ? undefined : new CustomTarget(target);
          registration.element = element;
          this.change((form) => (element ? readElement(form, registration, element) : form.removeElement(field, ...key)));
        },
        setValue: (value) =>
          this.change((form) => {
            const { element } = registration;
            const own = controlIn(form, field, part);
            if (!(element instanceof CustomTarget) || own === undefined) return form.setControlValue({ [field]: value });
            // Read as if a native element had the new value, so the subscriptions see a single change.
            return form.updateField(field, element.toElement(own.setControlValue(value as never)), ...key);
          }),
      },
    };
    this.registrations.set(id, registration);
    return registration;
  }
}

function keyArg(control: AnyControl, part: ItemKey | undefined): KeyArg {
  return control instanceof FormArrayControl && part !== undefined ? [part] : [];
}

function controlIn(form: AnyForm, field: string, part: ItemKey | undefined): FormControl<ElementKind> | undefined {
  const control = form.controls[field] as AnyControl;
  if (!(control instanceof FormArrayControl)) return control;
  return control.items.find((item) => item.key === part)?.control as FormControl<ElementKind> | undefined;
}

function isInvalid(control: FormControl<ElementKind> | undefined): true | undefined {
  return (control?.isTouched === true && control.validationState.result === ValidationResultEnum.Invalid) || undefined;
}

/** The form after reading an element. A value that the element can't show yet is kept. */
function readElement(form: AnyForm, { field, part }: Registration, element: DomElement | CustomTarget): AnyForm {
  const control = form.controls[field] as AnyControl;
  const own = controlIn(form, field, part);
  if (element instanceof CustomTarget) {
    return own === undefined ? form : form.updateField(field, element.toElement(own), ...keyArg(control, part));
  }
  const next = form.updateField(field, element, ...keyArg(control, part));
  return own === undefined || canShow(element, own) ? next : next.setControlValue({ [field]: control.controlValue });
}

/**
 * Whether the element can show the control's value. A select can't when the option isn't there yet (for example,
 * the options are still loading), and a file input never shows files that the user didn't choose.
 */
function canShow(element: DomElement, control: FormControl<ElementKind>): boolean {
  const value: unknown = control.controlValue;
  if (element instanceof HTMLSelectElement) {
    const options = [...element.options].map((option) => option.value);
    return [value].flat().every((selected) => selected === "" || options.includes(selected as string));
  }
  if (control.kind === ElementKind.File) {
    const shown = [...((element as HTMLInputElement).files ?? [])];
    const files = value as readonly File[];
    return files.length === shown.length && files.every((file, i) => file === shown[i]);
  }
  return true;
}

/**
 * Empties an element whose value the form removed, in the two cases where React can't: chosen files, and text that
 * isn't a number or a date (its `value` is already "", so React sees nothing to change).
 */
function clearLeftovers(element: DomElement, control: FormControl<ElementKind>): void {
  if (!(element instanceof HTMLInputElement)) return;
  const { data } = control;
  const hasOldText = element.validity.badInput && "badInput" in data && !data.badInput && data.value === "";
  const hasOldFiles = "files" in data && data.files.length === 0 && (element.files?.length ?? 0) > 0;
  if (hasOldText || hasOldFiles) element.value = "";
}

/** The `type` of an input whose item doesn't exist until the element is read. */
function typeOf(kind: ElementKind): { readonly type?: string; readonly multiple?: true } {
  if (kind === ElementKind.SelectMultiple) return { multiple: true };
  return kind.startsWith("input:") ? { type: kind.slice("input:".length) } : {};
}

function valueProps(
  kind: ElementKind,
  control: FormControl<ElementKind> | undefined,
  part: ItemKey | undefined,
): Readonly<Record<string, unknown>> {
  const value: unknown = control?.controlValue;
  switch (kind) {
    case ElementKind.RadioGroup:
      return { value: part, checked: value === part };
    case ElementKind.Checkbox:
      return { checked: value ?? false };
    case ElementKind.File:
      return {};
    case ElementKind.Select:
      return { value: value ?? "" };
    case ElementKind.SelectMultiple:
      return { value: value ?? [] };
    default:
      // The text of the element, not its value: "1.50" must not become "1.5" while the user types.
      return { value: control && "value" in control.data ? control.data.value : "" };
  }
}
