const shared = {
  setupFilesAfterEnv: ['<rootDir>/jest.setup.ts'],
  testPathIgnorePatterns: ['/node_modules/', '<rootDir>/dist/', '<rootDir>/app/'],
  moduleNameMapper: {
    '^@/(.*)$': '<rootDir>/$1',
  },
};

/** @type {import('jest').Config} */
module.exports = {
  projects: [
    {
      ...shared,
      displayName: 'app',
      preset: 'jest-expo',
      // Tests sit beside the file they test, as `<name>.test.ts(x)`. Never under
      // `app/`: expo-router turns every file there into a route.
      testMatch: ['<rootDir>/**/*.test.{ts,tsx}'],
    },
    {
      ...shared,
      displayName: 'web',
      // Draws with react-native-web, to read the HTML a browser gets.
      preset: 'jest-expo/web',
      setupFiles: [...require('jest-expo/web/jest-preset').setupFiles, '<rootDir>/jest.web-setup.ts'],
      testMatch: ['<rootDir>/**/*.web-test.tsx'],
    },
  ],
};
