const { createDefaultPreset } = require("ts-jest");

// jose is published as ES modules only: Jest has to compile it like the sources.
const tsJestTransformCfg = createDefaultPreset({
  tsconfig: { allowJs: true },
}).transform;

/** @type {import("jest").Config} **/
module.exports = {
  testEnvironment: "node",
  testPathIgnorePatterns: ["/node_modules/"],
  transformIgnorePatterns: ["/node_modules/(?!(\\.pnpm/)?jose[@/])"],
  transform: {
    "^.+\\.(t|j)s$": tsJestTransformCfg["^.+\\.tsx?$"],
  },
};
