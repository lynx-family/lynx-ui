// Copyright 2026 The Lynx Authors. All rights reserved.
// Licensed under the Apache License Version 2.0 that can be found in the
// LICENSE file in the root directory of this source tree.

import { execFile } from 'node:child_process'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import process from 'node:process'
import { fileURLToPath } from 'node:url'
import { promisify } from 'node:util'

const execFileAsync = promisify(execFile)

const repoRoot = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  '../..',
)
const rootPackageManager = JSON.parse(
  fs.readFileSync(path.join(repoRoot, 'package.json'), 'utf8'),
).packageManager

function parseArgs(argv) {
  let baseRef = null
  let concurrency = 4
  const filters = []

  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i]
    if (arg === '--') {
      continue
    }
    if (arg === '--base' && argv[i + 1]) {
      baseRef = argv[i + 1]
      i += 1
    } else if (arg === '--concurrency' && argv[i + 1]) {
      const parsed = Number.parseInt(argv[i + 1], 10)
      if (!Number.isInteger(parsed) || parsed < 1) {
        throw new Error(`Invalid --concurrency value: ${argv[i + 1]}`)
      }
      concurrency = parsed
      i += 1
    } else if (arg === '--filter' && argv[i + 1]) {
      filters.push(argv[i + 1])
      i += 1
    } else {
      throw new Error(`Unknown argument: ${arg}`)
    }
  }

  return { baseRef, concurrency, filters }
}

async function runCommand(command, args, { cwd, env } = {}) {
  try {
    return await execFileAsync(command, args, {
      cwd,
      env: {
        ...process.env,
        CI: 'true',
        ...env,
      },
      maxBuffer: 32 * 1024 * 1024,
    })
  } catch (error) {
    const stdout = typeof error?.stdout === 'string' ? error.stdout.trim() : ''
    const stderr = typeof error?.stderr === 'string' ? error.stderr.trim() : ''
    const details = [stdout, stderr].filter(Boolean).join('\n')
    throw new Error(
      `Command failed (${command} ${args.join(' ')}) in ${
        cwd ?? process.cwd()
      }${details ? `:\n${details}` : ''}`,
    )
  }
}

function listPublishablePackagesInGroup(groupRelDir) {
  const groupDir = path.join(repoRoot, groupRelDir)
  if (!fs.existsSync(groupDir)) {
    return []
  }

  return fs
    .readdirSync(groupDir, { withFileTypes: true })
    .filter(entry => entry.isDirectory())
    .sort((a, b) => a.name.localeCompare(b.name))
    .flatMap((entry) => {
      const packageDir = path.join(groupDir, entry.name)
      const manifestPath = path.join(packageDir, 'package.json')
      if (!fs.existsSync(manifestPath)) {
        return []
      }
      const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'))
      if (manifest.private === true) {
        return []
      }
      return [
        {
          dirName: entry.name,
          manifest,
          name: manifest.name,
          packageDir,
          relDir: `${groupRelDir}/${entry.name}`,
        },
      ]
    })
}

async function selectTargetExamples(allExamples, { baseRef, filters }) {
  if (filters.length > 0) {
    const filterSet = new Set(filters)
    const matched = allExamples.filter(
      pkg =>
        filterSet.has(pkg.name)
        || filterSet.has(pkg.dirName)
        || filterSet.has(pkg.relDir),
    )
    if (matched.length === 0) {
      throw new Error(
        `No example packages matched --filter: ${filters.join(', ')}`,
      )
    }
    return matched
  }

  if (!baseRef) {
    return allExamples
  }

  const { stdout } = await runCommand(
    'git',
    ['diff', '--name-only', `${baseRef}...HEAD`],
    { cwd: repoRoot },
  )
  const changedFiles = stdout
    .split('\n')
    .map(line => line.trim())
    .filter(Boolean)

  if (changedFiles.length === 0) {
    return []
  }

  const changedExampleDirs = new Set()
  for (const file of changedFiles) {
    if (file.startsWith('.changeset/') || file.endsWith('.md')) {
      continue
    }
    const match = /^apps\/examples\/([^/]+)\//u.exec(file)
    if (match) {
      changedExampleDirs.add(match[1])
      continue
    }
    // Shared library, workspace config, or CI/tooling changed: verify all examples.
    return allExamples
  }

  return allExamples.filter(pkg => changedExampleDirs.has(pkg.dirName))
}

async function mapConcurrent(items, limit, worker) {
  const results = Array.from({ length: items.length })
  let nextIndex = 0

  async function runWorker() {
    while (nextIndex < items.length) {
      const current = nextIndex
      nextIndex += 1
      results[current] = await worker(items[current], current)
    }
  }

  const workers = Array.from(
    { length: Math.min(limit, items.length) },
    () => runWorker(),
  )
  await Promise.all(workers)
  return results
}

async function packPackage(packageDir, destinationDir) {
  fs.mkdirSync(destinationDir, { recursive: true })
  await runCommand(
    'pnpm',
    ['pack', '--pack-destination', destinationDir],
    { cwd: packageDir },
  )
  const tarballs = fs
    .readdirSync(destinationDir)
    .filter(name => name.endsWith('.tgz'))
  if (tarballs.length !== 1) {
    throw new Error(
      `Expected exactly 1 tarball in ${destinationDir}, found ${tarballs.length}`,
    )
  }
  return path.join(destinationDir, tarballs[0])
}

async function prepackWorkspaceLibraries(tempRoot) {
  const libraries = [
    ...listPublishablePackagesInGroup('packages'),
    ...listPublishablePackagesInGroup('luna/packages'),
  ]
  const workspaceTarballs = new Map()

  await mapConcurrent(libraries, 8, async (lib) => {
    const destDir = path.join(
      tempRoot,
      'workspace-libs',
      lib.name.replaceAll('/', '__'),
    )
    const tarballPath = await packPackage(lib.packageDir, destDir)
    workspaceTarballs.set(lib.name, tarballPath)
  })

  return workspaceTarballs
}

function rewriteStandaloneManifest(projectDir, workspaceTarballs) {
  const manifestPath = path.join(projectDir, 'package.json')
  const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'))

  manifest.private = true
  delete manifest.publishConfig
  if (typeof rootPackageManager === 'string' && rootPackageManager.length > 0) {
    manifest.packageManager = rootPackageManager
  }

  for (const section of ['dependencies', 'devDependencies']) {
    const deps = manifest[section]
    if (!deps || typeof deps !== 'object') continue
    for (const depName of Object.keys(deps)) {
      const tarballPath = workspaceTarballs.get(depName)
      if (tarballPath) {
        deps[depName] = `file:${tarballPath}`
      }
    }
  }

  const overrides = {}
  for (const [pkgName, tarballPath] of workspaceTarballs.entries()) {
    overrides[pkgName] = `file:${tarballPath}`
  }
  manifest.pnpm = {
    ...manifest.pnpm,
    overrides: {
      ...manifest.pnpm?.overrides,
      ...overrides,
    },
  }

  fs.writeFileSync(manifestPath, `${JSON.stringify(manifest, null, 2)}\n`)
  return manifest
}

async function verifyExampleStandalone(example, tempRoot, workspaceTarballs) {
  const slug = example.name.replaceAll('/', '__')
  const packDir = path.join(tempRoot, 'example-packs', slug)
  const projectDir = path.join(tempRoot, 'projects', slug)

  const tarballPath = await packPackage(example.packageDir, packDir)
  fs.mkdirSync(projectDir, { recursive: true })
  await runCommand('tar', [
    '-xzf',
    tarballPath,
    '--strip-components=1',
    '-C',
    projectDir,
  ])

  // Strip prebuilt dist/ and CHANGELOG.md just like `agent-lynx examples init`.
  fs.rmSync(path.join(projectDir, 'dist'), { force: true, recursive: true })
  fs.rmSync(path.join(projectDir, 'CHANGELOG.md'), { force: true })

  if (!fs.existsSync(path.join(projectDir, 'tsconfig.json'))) {
    throw new Error(`${example.name}: packed tarball is missing tsconfig.json`)
  }

  const manifest = rewriteStandaloneManifest(projectDir, workspaceTarballs)

  await runCommand(
    'pnpm',
    ['install', '--ignore-workspace', '--no-frozen-lockfile'],
    { cwd: projectDir },
  )

  const tscBin = path.join(projectDir, 'node_modules/.bin/tsc')
  await runCommand(tscBin, ['-b', '--noEmit'], { cwd: projectDir })

  await runCommand('pnpm', ['run', 'build'], { cwd: projectDir })

  const distDir = path.join(projectDir, 'dist')
  if (!fs.existsSync(distDir)) {
    throw new Error(`${example.name}: build did not produce a dist/ directory`)
  }
  const emittedLynxBundles = fs
    .readdirSync(distDir, { recursive: true, withFileTypes: true })
    .filter(entry => entry.isFile() && entry.name.endsWith('.lynx.bundle'))
  if (emittedLynxBundles.length === 0) {
    throw new Error(
      `${example.name}: build did not emit any .lynx.bundle files in dist/`,
    )
  }

  if (manifest.scripts?.test) {
    await runCommand('pnpm', ['run', 'test'], { cwd: projectDir })
  }
}

async function main() {
  const options = parseArgs(process.argv.slice(2))
  const allExamples = listPublishablePackagesInGroup('apps/examples')
  const targets = await selectTargetExamples(allExamples, options)

  if (targets.length === 0) {
    console.log(
      'No publishable example packages affected; skipping standalone check.',
    )
    return
  }

  const tempRoot = fs.mkdtempSync(
    path.join(os.tmpdir(), 'lynx-ui-standalone-examples-'),
  )

  try {
    console.log(
      `Pre-packing workspace libraries and verifying ${targets.length} standalone example package(s) (concurrency=${options.concurrency})...`,
    )
    const workspaceTarballs = await prepackWorkspaceLibraries(tempRoot)

    const failures = []
    await mapConcurrent(targets, options.concurrency, async (example) => {
      const start = Date.now()
      try {
        await verifyExampleStandalone(example, tempRoot, workspaceTarballs)
        const elapsed = ((Date.now() - start) / 1000).toFixed(1)
        console.log(`  PASS ${example.name} (${elapsed}s)`)
      } catch (error) {
        const message = error instanceof Error ? error.message : String(error)
        console.error(`  FAIL ${example.name}\n${message}`)
        failures.push({ name: example.name, message })
      }
    })

    if (failures.length > 0) {
      console.error(
        `\nStandalone example check failed for ${failures.length}/${targets.length} package(s).`,
      )
      process.exitCode = 1
      return
    }

    console.log(
      `\nStandalone example check passed for ${targets.length} publishable example package(s).`,
    )
  } finally {
    fs.rmSync(tempRoot, { force: true, recursive: true })
  }
}

await main()
