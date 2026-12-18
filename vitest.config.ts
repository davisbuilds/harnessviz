import { configDefaults, defineConfig } from "vitest/config";

const browser = process.env.HARNESSVIZ_BROWSER === "1";

export default defineConfig({
  test: browser
    ? { include: ["tests/browser/**/*.test.ts"], testTimeout: 120_000, hookTimeout: 60_000, fileParallelism: false }
    : { exclude: [...configDefaults.exclude, "tests/browser/**"] },
});
