const { defineConfig } = require('vitest/config');
module.exports = defineConfig({
  test: {
    environment: 'node',
    globals: true,
    include: ['test/**/*.spec.js'],
    testTimeout: 20000,
    hookTimeout: 20000,
    coverage: {
      reporter: ['text', 'lcov'],
      include: ['src/**/*.js'],
      thresholds: {
        statements: 32,
        branches: 33,
        functions: 21,
        lines: 33,
      },
    },
  },
});
