import { realpathSync } from "node:fs";
import type { StorybookConfig } from "@storybook/react-vite";

const config: StorybookConfig = {
  stories: ["../stories/**/*.stories.tsx"],
  framework: "@storybook/react-vite",
  core: { disableTelemetry: true },
  viteFinal: (vite) => ({
    ...vite,
    server: {
      ...vite.server,
      // object-form-model is installed from its local folder, outside this one: Vite needs permission to serve it.
      fs: { allow: [".", realpathSync("node_modules/@developing-out-of-curiosity-ts/object-form-model")] },
    },
  }),
};

export default config;
