#!/usr/bin/env node

/**
 * Multi-worker development orchestration script
 *
 * This script spawns a single wrangler process with multiple -c flags,
 * allowing service bindings to work locally via a shared Miniflare instance.
 */

import { spawn } from 'node:child_process'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = dirname(fileURLToPath(import.meta.url))
const rootDir = join(__dirname, '..')

// List all worker configs to run together
// Order matters: gateway should be first for convenient port access
const workerConfigs = [
  'services/gateway/wrangler.toml',
  'services/users/wrangler.toml',
  'services/events/topic/wrangler.toml',
  'services/users/consumer/wrangler.toml'
  // Add more workers as you create them:
  // 'services/account/wrangler.toml',
  // 'services/account/consumer/wrangler.toml',
]

// Build wrangler command with all config files
const wranglerArgs = ['wrangler', 'dev']

for (const config of workerConfigs) {
  wranglerArgs.push('-c', join(rootDir, config))
}

// Shared state directory for all workers
wranglerArgs.push('--persist-to', join(rootDir, '.wrangler/state-shared'))

// Single inspector port for debugging
wranglerArgs.push('--inspector-port', '9229')

console.log('Starting workers:')
workerConfigs.forEach((config, i) => {
  console.log(`  ${i + 1}. ${config}`)
})
console.log('')
console.log('Gateway will be available at: http://localhost:8790')
console.log('RPC endpoint: http://localhost:8790/rpc')
console.log('')

// Spawn wrangler process
const child = spawn('npx', wranglerArgs, {
  stdio: 'inherit',
  cwd: rootDir,
  env: {
    ...process.env,
    FORCE_COLOR: '1'
  }
})

child.on('error', (error) => {
  console.error('Failed to start wrangler:', error)
  process.exit(1)
})

child.on('close', (code) => {
  process.exit(code ?? 0)
})

// Handle graceful shutdown
process.on('SIGINT', () => {
  child.kill('SIGINT')
})

process.on('SIGTERM', () => {
  child.kill('SIGTERM')
})
