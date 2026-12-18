// Copyright 2026 The Lynx Authors. All rights reserved.
// Licensed under the Apache License Version 2.0 that can be found in the
// LICENSE file in the root directory of this source tree.

import { existsSync } from 'node:fs'
import { mkdir, readFile, readdir, writeFile } from 'node:fs/promises'
import { resolve } from 'node:path'

import { build } from 'esbuild'
import postcss from 'postcss'
import tailwind from 'tailwindcss'
import loadConfig from 'tailwindcss/loadConfig.js'

const directories = await readdir('.')
const names = directories.filter(name => existsSync(resolve(name, 'index.js')))
  .sort()

const runtime = '@lynx-js/lynx-runtime'
const { version } = JSON.parse(
  await readFile(
    new URL(import.meta.resolve(runtime + '/package.json')),
    'utf8',
  ),
)
async function inline(thread) {
  const id = runtime + '/iife/' + thread
  const source = await readFile(new URL(import.meta.resolve(id)), 'utf8')
  return `// BEGIN ${id} (${version})
${source}
// END ${id}`
}
const main = await inline('mts')
const background = await inline('bts') + '\n'
const mount = await readFile('shared/mount.background.js', 'utf8')
const keyboard = await readFile('input/keyboard.background.js', 'utf8')
await mkdir('dist', { recursive: true })
await writeFile('dist/mount.background.js', background + mount)
const pages = {}
const layoutDefaults = new Map()
for (const name of names) {
  // A standalone script exposes just this module's named factories on the main thread.
  await build({
    stdin: {
      contents:
        `import * as api from './${name}/index.js'; Object.assign(globalThis, api)`,
      resolveDir: resolve('.'),
    },
    bundle: true,
    format: 'iife',
    // Standalone factories may also be concatenated into the same classic script.
    banner: {
      js: `if (typeof LynxRuntime === 'undefined') {
${main}
}`,
    },
    outfile: `dist/${name}.js`,
  })
  pages[name] = `./${name}/example.js`
}
function kebab(value) {
  return value.replace(/([a-z0-9])([A-Z])/g, '$1-$2').toLowerCase()
}

// Compile the actual example trees and handlers against composition bindings.
// These aliases apply only to examples. No ReactLynx bundle is embedded.
for (const name of [...names, 'shared']) {
  const path = `${name}/examples.json`
  if (!existsSync(path)) continue
  const { component, cases, layout = {}, linear = [] } = JSON.parse(
    await readFile(path, 'utf8'),
  )
  for (const entry of cases) {
    const id = kebab(component) + '-' + kebab(entry)
    if (pages[id]) throw new Error('Duplicate example ' + id)
    layoutDefaults.set(id, { direction: layout[entry] ?? 'column', linear })
    pages[id] = `../../apps/examples/${component}/${entry}/index.tsx`
  }
}
const { outputFiles } = await build({
  entryPoints: pages,
  bundle: true,
  write: false,
  format: 'iife',
  outdir: 'dist',
  legalComments: 'none',
  target: 'es2017',
  jsx: 'transform',
  define: {
    'lynx.__globalProps': 'demoGlobalProps',
    'lynx.querySelector': 'demoSelector',
    'SystemInfo': 'demoSystem',
  },
  jsxFactory: 'jsx',
  jsxFragment: 'Fragment',
  tsconfigRaw: { compilerOptions: { jsx: 'react' } },
  inject: [resolve('shared/fixtures/jsx.js')],
  alias: {
    '@lynx-js/react': resolve('shared/fixtures/jsx.js'),
    '@lynx-js/lynx-ui': resolve('shared/fixtures/controls.js'),
    '@lynx-js/motion/mini': resolve('shared/fixtures/motion.js'),
  },
})
const sources = new Map(outputFiles.map(file => [file.path, file.text]))
for (const name of Object.keys(pages)) {
  const source = ext => sources.get(resolve('dist', name + ext)) ?? ''
  let styles = source('.css')
  if (styles.includes('@tailwind ')) {
    const folder = resolve(pages[name], '..', '..')
    const config = loadConfig(resolve(folder, 'tailwind.config.ts'))
    config.content = [
      resolve(folder, '[A-Z]*/**/*.tsx'),
      resolve(folder, 'shared/**/*.tsx'),
    ]
    const compiled = await postcss([tailwind(config)]).process(styles, {
      from: undefined,
    })
    styles = compiled.css
  }
  // Raw LynXML views and TSX fixtures have different implicit child layout.
  // Type selectors keep explicit class/inline directions authoritative.
  const layout = layoutDefaults.get(name)
  if (layout) {
    const linear = layout.linear.length > 0
      ? layout.linear.join(',')
        + ' { display:linear; linear-orientation:vertical; }\n'
      : ''
    styles = 'view { flex-direction: ' + layout.direction + '; }\n' + linear
      + styles
  }
  const script = source('.js')
  if (!script) throw new Error('No script for ' + name)
  const handlers = (script.includes('lynx-ui.mount') ? mount : '')
    + (script.includes('lynx-ui.keyboard') ? keyboard : '')
  const worker = handlers
    ? `<script thread="background">\n${background}${handlers}</script>\n`
    : ''
  await writeFile(
    `dist/${name}.lynxml`,
    `<!doctype lynx>
<lynx engine-version="4.2" config='{"syncXElementRegistry":true}'>
<style>
${styles}</style>
<script thread="main">
${main}
${script}</script>
${worker}</lynx>
`,
  )
}
console.info(
  `Built ${names.length} compositions and ${
    Object.keys(pages).length
  } examples`,
)
