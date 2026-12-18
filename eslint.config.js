// ESLint flat config. Scope: TypeScript sources only.
// The static site under site/ and the gate scripts under scripts/ are not linted here;
// they are checked by scripts/check-changeset.sh, scripts/api-diff.sh and scripts/pr-size-check.sh.
import js from "@eslint/js";
import tseslint from "typescript-eslint";

export default tseslint.config(
  {
    ignores: ["node_modules/**", ".build/**", "dist/**", "site/**", "scripts/**"],
  },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    files: ["src/**/*.ts"],
    languageOptions: {
      ecmaVersion: 2022,
      sourceType: "module",
    },
    rules: {
      "no-console": "error",
      eqeqeq: ["error", "always"],
      "prefer-const": "error",
    },
  }
);
