import globals from 'globals';
import pluginJs from '@eslint/js';
import tseslint from 'typescript-eslint';
import prettierConfig from 'eslint-config-prettier';
import prettierPlugin from 'eslint-plugin-prettier';

/** @type {import('eslint').Linter.Config[]} */
export default [
    {
        ignores: ['dist/**', 'node_modules/**', 'coverage/**', '*.js', 'frontend/**'], // Ignore build output, compiled files, and the separate frontend package
    },
    { files: ['**/*.{js,mjs,cjs,ts}'] },
    { languageOptions: { globals: { ...globals.node, ...globals.jest } } }, // Add jest globals
    pluginJs.configs.recommended,
    ...tseslint.configs.recommended,
    prettierConfig, // Disable conflicting ESLint rules with Prettier
    {
        plugins: {
            prettier: prettierPlugin, // Add the Prettier plugin
        },
        rules: {
            'prettier/prettier': 'warn', // Show Prettier formatting issues as warnings
            // The base rule does not understand TypeScript enums, parameter properties,
            // or type-only usage, and it double-reports every real unused binding.
            // @typescript-eslint/no-unused-vars is the check that stays on.
            'no-unused-vars': 'off',
            '@typescript-eslint/no-unused-vars': [
                'warn',
                {
                    argsIgnorePattern: '^_',
                    varsIgnorePattern: '^_',
                    caughtErrorsIgnorePattern: '^_',
                },
            ],
            '@typescript-eslint/no-explicit-any': 'warn', // Warn on any usage instead of error
            '@typescript-eslint/no-require-imports': 'warn', // Warn on require imports
            'no-case-declarations': 'off', // Allow lexical declarations in case blocks
            'no-control-regex': 'off', // Allow ANSI escape codes in regex for colored terminal output
        },
    },
];
