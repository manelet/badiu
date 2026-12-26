const preset = require("jest-expo/jest-preset");

module.exports = {
  preset: "jest-expo",
  // Without it, Reanimated looks for its native code and stops.
  resolver: "react-native-reanimated/jest/resolver",
  setupFilesAfterEnv: ["<rootDir>/src/test/setup.ts"],
  moduleNameMapper: {
    "^@/assets/(.*)$": "<rootDir>/assets/$1",
    "^@/(.*)$": "<rootDir>/src/$1",
    // The SDK has only ES modules with named exports, so Babel must compile it for Jest.
    "^pocketbase$": "<rootDir>/node_modules/pocketbase/dist/pocketbase.es.js",
  },
  transformIgnorePatterns: preset.transformIgnorePatterns.map((pattern) => pattern.replace("(?!", "(?!.*pocketbase|")),
};
