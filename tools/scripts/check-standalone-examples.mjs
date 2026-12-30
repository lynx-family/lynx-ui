// Copyright 2026 The Lynx Authors. All rights reserved.
// Licensed under the Apache License Version 2.0 that can be found in the
// LICENSE file in the root directory of this source tree.

import assert from 'node:assert/strict'
import { execFile } from 'node:child_process'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { Readable } from 'node:stream'
import { promisify } from 'node:util'

const exec = promisify(execFile)
const temp = fs.mkdtempSync(path.join(os.tmpdir(), 'lynx-ui-examples-'))
const { packageManager } = JSON.parse(fs.readFileSync('package.json', 'utf8'))

function packages(pattern) {
  return fs.globSync(pattern).flatMap(file => {
    const manifest = JSON.parse(fs.readFileSync(file, 'utf8'))
    return manifest.private
      ? []
      : [{ name: manifest.name, cwd: path.dirname(file) }]
  })
}

async function pack({ name, cwd }) {
  const archive = path.join(temp, name.replace('/', '-') + '.tgz')
  await exec('pnpm', ['pack', '--out', archive], { cwd })
  return archive
}

// Wait for every active pack/build before cleaning up the shared temporary directory.
async function checkAll(items, check) {
  const errors = []
  await Readable.from(items).forEach(async item => {
    try {
      await check(item)
    } catch (error) {
      console.error(item.name, error.stdout, error.stderr)
      errors.push(error)
    }
  }, { concurrency: 4 })
  if (errors.length > 0) {
    throw new AggregateError(errors, 'Package verification failed')
  }
}

try {
  // Test unpublished workspace changes while keeping each consumer installation isolated.
  const overrides = {}
  await checkAll(
    packages('{packages,luna/packages}/*/package.json'),
    async pkg => {
      overrides[pkg.name] = 'file:' + await pack(pkg)
    },
  )

  const examples = packages('apps/examples/*/package.json')
  assert.ok(examples.length > 0)
  await checkAll(examples, async example => {
    const cwd = fs.mkdtempSync(path.join(temp, 'project-'))
    const archive = await pack(example)
    await exec('tar', ['-xzf', archive, '--strip-components=1'], { cwd })
    const dist = path.join(cwd, 'dist')
    const bundles = () => fs.globSync('*.lynx.bundle', { cwd: dist }).sort()
    const expected = bundles()
    assert.ok(expected.length > 0)
    fs.rmSync(dist, { recursive: true })
    const config = fs.readFileSync(path.join(cwd, 'lynx.config.mjs'), 'utf8')
    assert.doesNotMatch(
      config,
      /RSPEEDY_BUNDLE_ANALYSIS|lynx-ui:bundle-analysis-stats/u,
    )
    const file = path.join(cwd, 'package.json')
    const manifest = JSON.parse(fs.readFileSync(file, 'utf8'))
    assert.equal(manifest.name, example.name)
    assert.equal(manifest.scripts.prepack, undefined)
    assert.equal(manifest.publishConfig?.directory, undefined)
    assert.doesNotMatch(JSON.stringify(manifest), /"(?:workspace|catalog):/u)
    fs.writeFileSync(
      file,
      JSON.stringify({ ...manifest, packageManager, pnpm: { overrides } }),
    )
    await exec('pnpm', [
      'install',
      '--ignore-workspace',
      '--prefer-offline',
      '--no-frozen-lockfile',
    ], { cwd })
    await exec(path.join(cwd, 'node_modules/.bin/tsc'), [
      '-p',
      'tsconfig.json',
      '--noEmit',
    ], { cwd })
    await exec('pnpm', ['run', 'build'], { cwd })
    assert.deepEqual(bundles(), expected)
    console.log('Verified', example.name)
    fs.rmSync(cwd, { recursive: true })
  })
} finally {
  fs.rmSync(temp, { recursive: true, force: true })
}
