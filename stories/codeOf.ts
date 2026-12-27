/// <reference types="vite/client" />
import customAdapters from "./customAdapters.stories.tsx?raw";
import typedForm from "./useTypedForm.stories.tsx?raw";
import guide from "./elementHooks/guide.stories.tsx?raw";

const components = import.meta.glob<string>("./elementHooks/components/*.{ts,tsx}", { query: "?raw", import: "default", eager: true });

/**
 * The code of some declarations of the stories, by name, so the guides always show the code that runs. Throws when a
 * name isn't there any more.
 */
const codeIn =
  (source: string, file: string) =>
  (...names: readonly string[]): string =>
    names.map((name) => declaration(source, file, name)).join("\n\n");

export const codeOf = codeIn(customAdapters, "customAdapters.stories.tsx");
export const hookCodeOf = codeIn([guide, ...Object.values(components)].join("\n"), "stories/elementHooks");
export const typedFormCodeOf = codeIn(typedForm, "useTypedForm.stories.tsx");

/** The whole file of a component of the element hooks, and the ones that it imports, as an app would write them. */
export function filesOf(name: string): string {
  const files = new Map<string, string>();
  const add = (file: string) => {
    if (files.has(file)) return;
    const path = Object.keys(components).find((key) => key.replace(/\.tsx?$/, "").endsWith(`/${file}`));
    const source = path && components[path];
    if (!source) throw new Error(`"${file}" is not in stories/elementHooks/components`);
    files.set(file, `// ${path.split("/").at(-1)}\n${source.replace("../../../src/index.js", "@developing-out-of-curiosity-ts/typed-form-react").trim()}`);
    for (const [, imported] of source.matchAll(/from "\.\/(\w+)\.js"/g)) add(imported!);
  };
  add(name);
  return [...files.values()].join("\n\n");
}

function declaration(source: string, file: string, name: string): string {
  const lines = source.split("\n");
  const start = lines.findIndex((line) => new RegExp(`^(?:export )?(interface|class|function|const) ${name}\\b`).test(line));
  // A declaration ends in the first line without indentation that closes it.
  const length = lines.slice(start).findIndex((line) => /^\}(\)?;?|\)\..*;)$/.test(line));
  if (start === -1 || length === -1) throw new Error(`"${name}" is not in ${file}`);
  return lines.slice(start, start + length + 1).join("\n").replace(/^export /, "");
}
