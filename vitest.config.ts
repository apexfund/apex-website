import { allowedNodeEnvironmentFlags } from 'node:process'
import { defineConfig } from 'vitest/config'

export default defineConfig({
  test: {
    environment: 'edge-runtime',
    // Edge workers do not use the host Node process's Web Storage API.
    execArgv: allowedNodeEnvironmentFlags.has('--no-experimental-webstorage')
      ? ['--no-experimental-webstorage']
      : [],
  },
})
