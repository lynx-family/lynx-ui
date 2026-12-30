// Copyright 2026 The Lynx Authors. All rights reserved.
// Licensed under the Apache License Version 2.0 that can be found in the
// LICENSE file in the root directory of this source tree.

import { execFileSync } from 'node:child_process'
import path from 'node:path'
import process from 'node:process'
import { fileURLToPath } from 'node:url'

const repoRoot = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  '../..',
)

const RSPEEDY_BOOLEAN_FLAGS = new Set(['--watch', '--no-env', '-h', '--help'])
const RSPEEDY_SINGLE_VALUE_FLAGS = new Set([
  '--env-mode',
  '-m',
  '--mode',
  '-r',
  '--root',
])

function partitionBundleAnalysisArgs(args) {
  const turboArgs = []
  const rspeedyArgs = []

  for (let i = 0; i < args.length; i += 1) {
    const arg = args[i]
    if (arg === '--') {
      continue
    }
    if (RSPEEDY_BOOLEAN_FLAGS.has(arg)) {
      rspeedyArgs.push(arg)
      continue
    }

    const eqIndex = arg.indexOf('=')
    const flagName = eqIndex === -1 ? arg : arg.slice(0, eqIndex)
    if (flagName === '--environment') {
      rspeedyArgs.push(arg)
      if (eqIndex === -1) {
        while (i + 1 < args.length && !args[i + 1].startsWith('-')) {
          rspeedyArgs.push(args[i + 1])
          i += 1
        }
      }
      continue
    }
    if (RSPEEDY_SINGLE_VALUE_FLAGS.has(flagName)) {
      rspeedyArgs.push(arg)
      if (eqIndex === -1 && i + 1 < args.length) {
        rspeedyArgs.push(args[i + 1])
        i += 1
      }
      continue
    }

    if (flagName === '-c' || flagName === '--config') {
      throw new Error(
        'Custom --config cannot be combined with RSPEEDY_BUNDLE_ANALYSIS.',
      )
    }

    turboArgs.push(arg)
  }

  return { rspeedyArgs, turboArgs }
}

function runPnpm(args) {
  execFileSync('pnpm', args, {
    cwd: repoRoot,
    stdio: 'inherit',
  })
}

const forwardedArgs = process.argv.slice(2)

if (process.env['RSPEEDY_BUNDLE_ANALYSIS']) {
  const { rspeedyArgs, turboArgs } = partitionBundleAnalysisArgs(forwardedArgs)
  // Build workspace library dependencies first via Turbo, then build example
  // packages with the bundle-analysis wrapper config so published
  // lynx.config.mjs files stay free of monorepo-only imports.
  runPnpm([
    'exec',
    'turbo',
    'build',
    '--filter=./apps/examples/*...',
    '--filter=!./apps/examples/*',
    ...turboArgs,
  ])
  runPnpm([
    '--filter',
    './apps/examples/*',
    '--workspace-concurrency=4',
    'exec',
    'rspeedy',
    'build',
    '--config',
    '../../../tools/configs/bundleAnalysisConfig.mjs',
    ...rspeedyArgs,
  ])
} else {
  runPnpm([
    'exec',
    'turbo',
    'build',
    '--filter=./apps/examples/*',
    ...forwardedArgs,
  ])
}
