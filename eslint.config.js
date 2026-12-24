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
  },
  {
    // 迁移自 v18 单文件产物的场景源码：逐字符搬移以保证与线上画面逐像素等价，
    // 不做风格改写（var 提升与 == 的既有行为一改就可能改变逻辑），
    // 因此这批规则在 src/scene/ 内豁免；逐模块收敛登记在 docs/tech-debt.md TD-10。
    files: ["src/scene/**/*.ts"],
    rules: {
      // 迁移保留的 console.warn/error 只出现在 catch 兜底上报路径，属有意保留的可观测性。
      "no-console": "off",
      "no-var": "off",
      eqeqeq: "off",
      "prefer-const": "off",
      "prefer-rest-params": "off",
      "no-empty": "off",
      "no-undef": "off",
      "@typescript-eslint/no-unused-vars": "off",
      "@typescript-eslint/ban-ts-comment": "off",
    },
  }
);
