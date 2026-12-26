import source from "./customAdapters.stories.tsx?raw";

/**
 * The code of some declarations of the stories, by name, so the guide always shows the code that runs. Throws when a
 * name isn't there any more.
 */
export function codeOf(...names: readonly string[]): string {
  return names.map(declaration).join("\n\n");
}

function declaration(name: string): string {
  const lines = source.split("\n");
  const start = lines.findIndex((line) => new RegExp(`^(interface|class|function|const) ${name}\\b`).test(line));
  // A declaration ends in the first line without indentation that closes it.
  const length = lines.slice(start).findIndex((line) => /^\}(\)?;?|\)\..*;)$/.test(line));
  if (start === -1 || length === -1) throw new Error(`"${name}" is not in customAdapters.stories.tsx`);
  return lines.slice(start, start + length + 1).join("\n");
}
