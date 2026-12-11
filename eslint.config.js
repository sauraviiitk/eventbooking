import js from '@eslint/js';
import prettier from 'eslint-config-prettier';
import globals from 'globals';
import reactHooks from 'eslint-plugin-react-hooks';
import tseslint from 'typescript-eslint';

export default tseslint.config(
  {
    ignores: ['**/dist/**', '**/coverage/**', '**/reports/**', '**/node_modules/**'],
  },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    languageOptions: {
      globals: { ...globals.node },
    },
    rules: {
      '@typescript-eslint/consistent-type-imports': 'error',
      '@typescript-eslint/no-unused-vars': [
        'error',
        { argsIgnorePattern: '^_', varsIgnorePattern: '^_' },
      ],
      eqeqeq: ['error', 'always'],
      'no-console': 'warn',
    },
  },
  {
    files: ['apps/web/**/*.{ts,tsx}'],
    ignores: ['apps/web/e2e/**'],
    ...reactHooks.configs.flat['recommended-latest'],
    languageOptions: {
      globals: { ...globals.browser },
    },
  },
  {
    files: ['apps/api/prisma/**/*.ts'],
    rules: { 'no-console': 'off' },
  },
  // Architecture boundaries: dependencies point inward to the domain.
  {
    files: ['apps/api/src/domain/**/*.ts'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              group: ['@/application/*', '@/infrastructure/*', '@/interface/*', '@/config/*'],
              message: 'The domain imports nothing outside the domain.',
            },
            {
              group: ['express', '@prisma/*', 'jsonwebtoken', 'bcryptjs', 'pino*', 'zod'],
              message: 'The domain must stay free of frameworks and libraries.',
            },
          ],
        },
      ],
    },
  },
  {
    files: ['apps/api/src/application/**/*.ts'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              group: ['@/infrastructure/*', '@/interface/*'],
              message: 'Use cases depend on ports, never on adapters or HTTP.',
            },
            {
              group: ['express', '@prisma/*', 'jsonwebtoken', 'bcryptjs'],
              message: 'Use cases depend on ports, never on frameworks.',
            },
          ],
        },
      ],
    },
  },
  prettier,
);
