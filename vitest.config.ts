import { defineConfig } from 'vitest/config'

export default defineConfig({
  test: {
    include: ['tests/**/*.test.ts', 'web/test/**/*.test.ts', 'functions/test/**/*.test.ts'],
    // all test files share one Firestore emulator and wipe it, so run them one at a time
    fileParallelism: false,
  },
})
