// ESLint flat config for the whole monorepo.
import js from '@eslint/js';
import tseslint from 'typescript-eslint';
import reactHooks from 'eslint-plugin-react-hooks';
import globals from 'globals';

export default tseslint.config(
  {
    ignores: ['**/dist/**', '**/node_modules/**', 'documentation/**', '**/src-tauri/**', 'apps/comfyui/pack/web/**', 'tools/figma-file/code.js', 'tools/figma-capture/code.js']
  },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    rules: {
      '@typescript-eslint/no-unused-vars': ['error', { argsIgnorePattern: '^_', varsIgnorePattern: '^_' }],
      'no-empty': 'error'
    }
  },
  {
    files: ['packages/*/src/**/*.{ts,tsx}', 'apps/*/src/**/*.{ts,tsx}'],
    languageOptions: { globals: globals.browser },
    plugins: { 'react-hooks': reactHooks },
    rules: {
      'react-hooks/rules-of-hooks': 'error',
      'react-hooks/exhaustive-deps': 'error'
    }
  },
  {
    // Library components stay app-agnostic: text arrives through props (a labels prop with
    // defaults), data through the caller. Nothing in packages/ may import from an app.
    files: ['packages/*/src/**/*.{ts,tsx}'],
    rules: {
      'no-restricted-imports': ['error', {
        patterns: [
          { group: ['**/apps/**'], message: 'Packages must not import from an app.' }
        ]
      }]
    }
  },
  {
    files: ['scripts/**/*.{js,ts}', 'tools/**/*.{ts,mjs}', '*.config.{js,ts}'],
    languageOptions: { globals: globals.node }
  },
  {
    // A Figma development plugin: one classic script run inside Figma, where `figma` is a global
    files: ['tools/figma-library/**/*.js'],
    languageOptions: { sourceType: 'script', globals: { figma: 'readonly', console: 'readonly' } }
  },
  {
    // figma-capture: walk.js runs in the page, capture.mjs hands functions to the page too, and
    // plugin.js runs in Figma after the captured DATA (code.js = DATA + plugin.js)
    files: ['tools/figma-capture/walk.js'],
    languageOptions: { sourceType: 'script', globals: globals.browser }
  },
  {
    files: ['tools/figma-capture/capture.mjs'],
    languageOptions: { globals: { ...globals.node, ...globals.browser } }
  },
  {
    files: ['tools/figma-capture/plugin.js'],
    languageOptions: { sourceType: 'script', globals: { figma: 'readonly', DATA: 'readonly', console: 'readonly', setTimeout: 'readonly' } }
  }
);
