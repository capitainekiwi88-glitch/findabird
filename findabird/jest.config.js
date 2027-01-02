// Configuration des tests (Jest + jest-expo).
module.exports = {
  preset: 'jest-expo',
  moduleNameMapper: {
  '^@/assets/(.*)$': '<rootDir>/assets/$1',
  '^@/(.*)$': '<rootDir>/src/$1',
},
  testMatch: ['<rootDir>/__tests__/**/*.test.ts?(x)'],
  collectCoverageFrom: [
    'src/lib/rules/**/*.ts',
    'src/lib/data/user-data.ts',
    'src/lib/sync/sync-service.ts',
    'src/lib/sync/offline-sync-strategy.ts',
    'src/hooks/use-carnet-data.ts',
  ],
  coverageReporters: ['text', 'text-summary', 'lcov', 'html', 'json-summary'],
  coverageThreshold: { global: { statements: 90, branches: 85, functions: 90, lines: 90 } },
};
