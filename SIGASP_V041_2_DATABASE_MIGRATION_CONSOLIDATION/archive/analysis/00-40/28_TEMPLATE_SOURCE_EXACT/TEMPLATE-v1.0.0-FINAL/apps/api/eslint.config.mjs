import globals from 'globals';

export default [{
  ignores: ['node_modules/**'],
  languageOptions: { globals: { ...globals.node, ...globals.jest } },
  rules: {
    'no-unused-vars': 'warn',
    'no-undef': 'error',
  },
}];
