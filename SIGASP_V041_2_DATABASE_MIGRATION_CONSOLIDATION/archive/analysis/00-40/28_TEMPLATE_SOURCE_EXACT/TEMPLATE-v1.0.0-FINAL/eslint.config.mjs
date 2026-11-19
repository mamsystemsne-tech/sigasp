import eslintConfigNext from 'eslint-config-next';
export default [
  { ignores: ['apps/web/.next/**', 'apps/web/public/gull-assets/**', 'coverage/**', 'dist/**'] },
  ...eslintConfigNext,
];
