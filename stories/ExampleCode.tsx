import { Source } from "@storybook/addon-docs/blocks";
import { ensure, ThemeProvider, themes } from "storybook/theming";

const theme = ensure(themes.light);

/** The code of an example, below it. `Source` is made for the guides: in a story it needs its theme. */
export function ExampleCode({ code }: { readonly code: string }) {
  return (
    <section aria-label="Code">
      <ThemeProvider theme={theme}>
        <Source language="tsx" code={code} />
      </ThemeProvider>
    </section>
  );
}
