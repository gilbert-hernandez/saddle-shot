import js from '@eslint/js';
import globals from 'globals';
import prettier from 'eslint-config-prettier';

// The engine must give the same results everywhere, so it can't use anything outside the rules.
const purity = 'The engine must be pure and deterministic.';
const pureRules = {
  'no-restricted-imports': [
    'error',
    {
      patterns: [
        {
          regex: '^(?!\\./[\\w-]+\\.js$|\\.\\./courses/[\\w-]+\\.js$|\\.\\./config/(rules|records)\\.js$)',
          message: `${purity} Import only from core, courses, config/rules.js and config/records.js.`,
        },
      ],
    },
  ],
  'no-restricted-globals': [
    'error',
    ...[...new Set([...Object.keys(globals.browser), ...Object.keys(globals.node), 'Date', 'Intl', 'globalThis'])].map(
      (name) => ({ name, message: purity }),
    ),
  ],
  'no-restricted-syntax': [
    'error',
    ...[
      'MemberExpression[object.name="Math"][computed=true]',
      'MemberExpression[object.name="Math"][property.name!=/^(abs|floor|imul|max|min)$/]',
      ':not(MemberExpression) > Identifier[name="Math"]',
    ].map((selector) => ({ selector, message: `${purity} Use only Math.abs, floor, imul, max and min.` })),
    { selector: 'Literal[raw=/^[0-9_]*[.][0-9]|^[0-9._]+e-/i]', message: `${purity} Use integers only.` },
    { selector: 'ImportExpression', message: `${purity} No dynamic imports.` },
    { selector: 'MetaProperty', message: `${purity} No import.meta.` },
  ],
};

export default [
  {
    ignores: ['dist/', 'coverage/', 'test-results/', 'playwright-report/', 'videos/', 'release/', 'openspec/'],
  },
  js.configs.recommended,
  {
    rules: {
      // Allow intentionally unused args/vars like Phaser's update(_time, delta).
      'no-unused-vars': [
        'error',
        { argsIgnorePattern: '^_', varsIgnorePattern: '^_', caughtErrorsIgnorePattern: '^_' },
      ],
    },
  },
  // Game code runs in the browser.
  { files: ['src/**/*.js'], languageOptions: { globals: globals.browser } },
  {
    files: [
      'src/core/**/*.js',
      'src/courses/**/*.js',
      'src/config/rules.js',
      'src/config/records.js',
      'src/config/balance.js',
    ],
    rules: pureRules,
  },
  // The bot and the simulation (SS-12) must give the same numbers everywhere too; they drive the engine.
  {
    files: ['src/sim/**/*.js'],
    rules: {
      ...pureRules,
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              regex: '^(?!\\./[\\w-]+\\.js$|\\.\\./(core|courses)/[\\w-]+\\.js$|\\.\\./config/(rules|balance)\\.js$)',
              message: `${purity} The simulation imports only from sim, core, courses, config/rules.js and config/balance.js.`,
            },
          ],
        },
      ],
    },
  },
  // Course data is read by the engine, never the other way round.
  {
    files: ['src/courses/**/*.js'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              regex: '^(?!\\./[\\w-]+\\.js$|\\.\\./config/rules\\.js$)',
              message: `${purity} Course data imports only other course files and config/rules.js.`,
            },
          ],
        },
      ],
    },
  },
  {
    // SS-18: balance.js is data the sim reads, import-free like the rules.
    files: ['src/config/rules.js', 'src/config/records.js', 'src/config/balance.js'],
    rules: { 'no-restricted-imports': ['error', { patterns: [{ regex: '.', message: purity }] }] },
  },
  // Unit tests run in Node (Vitest).
  { files: ['tests/**/*.js'], languageOptions: { globals: globals.node } },
  // Playwright specs run in Node but pass callbacks into the page.
  { files: ['e2e/**/*.js'], languageOptions: { globals: { ...globals.node, ...globals.browser } } },
  // Scripts and root config files run in Node; record.js also passes callbacks into the page.
  { files: ['scripts/**/*.js', '*.config.js'], languageOptions: { globals: { ...globals.node, ...globals.browser } } },
  // Build-time constants injected by vite.config.js `define` (declared in src/types/globals.d.ts).
  {
    files: ['src/**/*.js', 'tests/**/*.js'],
    languageOptions: { globals: { __APP_VERSION__: 'readonly', __APP_COMMIT__: 'readonly' } },
  },
  prettier,
];
