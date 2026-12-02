// @ts-check

const { createLintConfig } = require('@openedx/frontend-base/tools');

module.exports = createLintConfig(
  {
    files: [
      'src/**/*',
      'site.config.*',
      // Nothing in the shared config names .jsx, so ESLint would skip those files: this can go
      // once https://github.com/openedx/frontend-base/issues/327 is fixed.
      '**/*.jsx',
    ],
  },
  {
    ignores: [
      'coverage/*',
      'dist/*',
      'documentation/*',
      'node_modules/*',
      '**/__mocks__/*',
      '**/__snapshots__/*',
    ],
  },
);
