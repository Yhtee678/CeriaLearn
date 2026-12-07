import parser from '@typescript-eslint/parser'

export default [
  { ignores: ['dist/**', '.reference/**', 'test-results/**', 'playwright-report/**'] },
  {
    files: ['**/*.ts', '**/*.tsx'],
    languageOptions: { parser, parserOptions: { ecmaVersion: 'latest', sourceType: 'module', ecmaFeatures: { jsx: true } } },
    rules: { 'no-debugger': 'error', 'no-duplicate-imports': 'error', 'no-unreachable': 'error', 'no-constant-condition': 'error' },
  },
]
