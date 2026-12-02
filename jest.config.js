const { createConfig } = require('@openedx/frontend-base/tools');

module.exports = createConfig('test', {
  setupFilesAfterEnv: [
    '<rootDir>/src/setupTest.ts',
  ],
  coveragePathIgnorePatterns: [
    'src/setupTest.ts',
    'src/i18n',
    'src/__mocks__',
    // Test helpers and mock data only ever imported by tests.
    'testUtils',
    'src/data/services/lms/fakeData',
    'src/test',
  ],
  moduleNameMapper: {
    '\\.svg$': '<rootDir>/src/__mocks__/svg.js',
    '\\.png$': '<rootDir>/src/__mocks__/file.js',
    '^@src/(.*)$': '<rootDir>/src/$1',
  },
});
