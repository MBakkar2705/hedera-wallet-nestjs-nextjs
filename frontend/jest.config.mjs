import nextJest from "next/jest.js";

// next/jest loads next.config.ts and prepares the transform, the CSS and the
// image imports for Jest.
const createJestConfig = nextJest({ dir: "./" });

/** @type {import("jest").Config} */
const config = {
  coverageProvider: "v8",
  // Tests that do not need the DOM say so with "@jest-environment node".
  testEnvironment: "jsdom",
  setupFilesAfterEnv: ["<rootDir>/jest.setup.ts"],
  // More margin than the default of 5 seconds. The specs of the pages type in
  // forms, and they run slower when all the suites run together.
  testTimeout: 15000,
  moduleNameMapper: { "^@/(.*)$": "<rootDir>/$1" },
  collectCoverageFrom: [
    "lib/**/*.{ts,tsx}",
    "components/**/*.{ts,tsx}",
    "app/**/page.tsx",
    "proxy.ts",
    "!**/*.spec.{ts,tsx}",
    "!lib/test-utils.tsx",
  ],
};

export default createJestConfig(config);
