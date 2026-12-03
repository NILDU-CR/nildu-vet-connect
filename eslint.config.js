import js from "@eslint/js";
import { defineConfig, globalIgnores } from "eslint/config";
import globals from "globals";
import reactHooks from "eslint-plugin-react-hooks";
import { reactRefresh } from "eslint-plugin-react-refresh";
import tseslint from "typescript-eslint";

export default defineConfig(
  globalIgnores(["dist"]),
  {
    files: ["**/*.{ts,tsx}"],
    extends: [js.configs.recommended, tseslint.configs.recommended, reactHooks.configs.flat.recommended, reactRefresh.configs.vite()],
    languageOptions: {
      ecmaVersion: 2020,
      globals: globals.browser,
    },
    rules: {
      // Aviso, no error, como antes; las opciones (allowConstantExport) vienen de la configuración "vite" del plugin.
      "react-refresh/only-export-components": "warn",
      "@typescript-eslint/no-unused-vars": "off",
    },
  },
  // Lo que corre en Node.js y no en el navegador: la función de Vercel, su lógica y la configuración de Vite.
  {
    files: ["api/**/*.ts", "src/server/**/*.ts", "vite-plugins/**/*.ts", "vite.config.ts"],
    languageOptions: { globals: globals.node },
  },
);
