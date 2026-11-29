import { defineConfig } from 'oxlint';
import solidV2 from 'eslint-plugin-solid/configs/v2';

const message = 'Use the storage module (src/data/applications.ts) instead.';

export default defineConfig({
  jsPlugins: ['eslint-plugin-solid'],
  ignorePatterns: ['**/*.gen.*', 'dist'],
  settings: solidV2.settings,
  rules: {
    ...solidV2.rules,
    'solid/reactivity': 'error',
    'no-restricted-globals': ['error', { name: 'localStorage', message }],
    // Leaving out `object` blocks this property on any object.
    'no-restricted-properties': ['error', { property: 'localStorage', message }],
  },
  overrides: [
    {
      // Tests may set up and clear saved data directly.
      files: ['src/data/applications.ts', '**/*.test.{ts,tsx}'],
      rules: {
        'no-restricted-globals': 'off',
        'no-restricted-properties': 'off',
      },
    },
  ],
});
