import { type Ref, useCallback, useRef } from "react";
import type { DomElement } from "@developing-out-of-curiosity-ts/typed-form/dom";

/** Keeps the element, gives it to the `ref` of the app too, and listens to what can change its value. */
export function useElementRef<Element extends DomElement>(own: { current: Element | null }, outer: Ref<Element> | undefined, sync: () => void) {
  const cleanup = useRef<(() => void) | undefined>(undefined);
  return useCallback(
    (element: Element | null) => {
      cleanup.current?.();
      cleanup.current = undefined;
      own.current = element;
      if (element === null) return;
      // On the root, because a radio doesn't get an event when another one of its group is chosen.
      const root = element.getRootNode();
      // The event comes before the browser empties the form.
      const syncLater = () => setTimeout(sync);
      root.addEventListener("input", sync, true);
      root.addEventListener("change", sync, true);
      root.addEventListener("reset", syncLater, true);
      const release = assign(outer, element);
      cleanup.current = () => {
        root.removeEventListener("input", sync, true);
        root.removeEventListener("change", sync, true);
        root.removeEventListener("reset", syncLater, true);
        release();
      };
    },
    [own, outer, sync],
  );
}

/** Returns what undoes it. Since React 19, a `ref` can return its own. */
function assign<Element>(ref: Ref<Element> | undefined, element: Element): () => void {
  if (typeof ref === "function") {
    const release = ref(element);
    return typeof release === "function" ? release : () => ref(null);
  }
  if (ref) ref.current = element;
  return () => {
    if (ref) ref.current = null;
  };
}
