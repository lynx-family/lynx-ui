// Copyright 2026 The Lynx Authors. All rights reserved.
// Licensed under the Apache License Version 2.0 that can be found in the
// LICENSE file in the root directory of this source tree.

import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

import {
  formatPackageFilesFailures,
  inspectWorkspacePackageFiles,
} from './check-package-files.mjs'
import { getComponentPackageDirectories } from '../configs/component-packages.mjs'

const repoRoot = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  '../..',
)
const packagesRoot = path.join(repoRoot, 'packages')
const ts = await import(
  pathToFileURL(
    path.join(
      packagesRoot,
      'lynx-ui-button/node_modules/typescript/lib/typescript.js',
    ),
  )
)

const assetImportRE =
  /\.(?:css|less|sass|scss|svg|png|jpe?g|gif|webp|avif)(?:\?.*)?$/i
const resolutionDiagnosticCodes = new Set([2307, 2834, 2835, 7016])

function getPackageEntries() {
  return getComponentPackageDirectories(repoRoot).flatMap(
    (packageRoot) => {
      if (!path.basename(packageRoot).startsWith('lynx-ui')) return []
      const packageJsonPath = path.join(packageRoot, 'package.json')
      if (!fs.existsSync(packageJsonPath)) return []

      const packageJson = JSON.parse(fs.readFileSync(packageJsonPath, 'utf8'))
      if (packageJson.private || !packageJson.types) return []

      const typesEntry = path.resolve(packageRoot, packageJson.types)
      if (!fs.existsSync(typesEntry)) {
        throw new Error(
          `${packageJson.name}: missing declaration entry ${
            path.relative(repoRoot, typesEntry)
          }; build packages before running this check.`,
        )
      }

      return [{ name: packageJson.name, packageRoot, typesEntry }]
    },
  )
}

function getRelativeSpecifier(diagnostic) {
  const match = ts.flattenDiagnosticMessageText(diagnostic.messageText, '\n')
    .match(
      /(?:module|path) ['"](\.{1,2}\/[^'"]+)['"]/i,
    )
  if (match) return match[1]

  if (diagnostic.file && diagnostic.start !== undefined) {
    const token = ts.getTokenAtPosition(diagnostic.file, diagnostic.start)
    if (ts.isStringLiteralLike(token) && token.text.startsWith('.')) {
      return token.text
    }
  }
}

function isRelevantDiagnostic(diagnostic, packages) {
  if (!diagnostic.file || !resolutionDiagnosticCodes.has(diagnostic.code)) {
    return false
  }

  const packageEntry = packages.find(({ packageRoot }) =>
    diagnostic.file.fileName.startsWith(
      `${packageRoot}${path.sep}dist${path.sep}`,
    )
  )
  if (!packageEntry) return false

  const specifier = getRelativeSpecifier(diagnostic)
  return Boolean(specifier && !assetImportRE.test(specifier))
}

function formatDiagnostic(diagnostic) {
  if (!diagnostic.file) {
    return `TS${diagnostic.code}: ${
      ts.flattenDiagnosticMessageText(diagnostic.messageText, '\n')
    }`
  }

  const position = diagnostic.file.getLineAndCharacterOfPosition(
    diagnostic.start ?? 0,
  )
  const location = `${path.relative(repoRoot, diagnostic.file.fileName)}:${
    position.line + 1
  }:${position.character + 1}`
  return `${location} TS${diagnostic.code}: ${
    ts.flattenDiagnosticMessageText(diagnostic.messageText, '\n')
  }`
}

function checkGestureRuntimeConsumerTypes(label, moduleResolution, module) {
  const gestureRuntimeBridgePath = path.join(
    packagesRoot,
    'lynx-ui-list',
    '__gesture-runtime__.mts',
  )
  const consumerPath = path.join(
    packagesRoot,
    'lynx-ui',
    '__gesture-props-consumer__.mts',
  )
  const virtualFiles = new Map([
    [
      gestureRuntimeBridgePath,
      `export type {
  BaseGesture,
  ComposedGesture,
  DefaultScrollGesture,
  FlingGesture,
  LongPressGesture,
  NativeGesture,
  PanGesture,
  TapGesture,
} from '@lynx-js/gesture-runtime'
`,
    ],
    [
      consumerPath,
      `import type {
  FeedListProps as AggregateFeedListProps,
  ListProps as AggregateListProps,
  ScrollCoordinatorProps as AggregateScrollCoordinatorProps,
  ScrollViewProps as AggregateScrollViewProps,
  SheetGestureRelations as AggregateSheetGestureRelations,
  SheetNestedScrollRenderProps as AggregateSheetNestedScrollRenderProps,
} from './dist/index.js'
import type { FeedListProps } from '@lynx-js/lynx-ui-feed-list'
import type { ListProps } from '@lynx-js/lynx-ui-list'
import type { ScrollCoordinatorProps } from '@lynx-js/lynx-ui-scroll-coordinator'
import type { ScrollViewProps } from '@lynx-js/lynx-ui-scroll-view'
import type {
  SheetGestureRelations,
  SheetNestedScrollRenderProps,
} from '@lynx-js/lynx-ui-sheet'
import type {
  BaseGesture,
  ComposedGesture,
  DefaultScrollGesture,
  FlingGesture,
  LongPressGesture,
  NativeGesture,
  PanGesture,
  TapGesture,
} from '../lynx-ui-list/__gesture-runtime__.mjs'

declare const gesture:
  | BaseGesture
  | ComposedGesture
  | DefaultScrollGesture
  | FlingGesture
  | LongPressGesture
  | NativeGesture
  | PanGesture
  | TapGesture
declare const sheetRenderProps: SheetNestedScrollRenderProps
declare const aggregateSheetRenderProps: AggregateSheetNestedScrollRenderProps

export const listGesture: ListProps['main-thread:gesture'] = gesture
export const feedListGesture: FeedListProps['main-thread:gesture'] = gesture
export const scrollViewGesture: ScrollViewProps['main-thread:gesture'] = gesture
export const coordinatorGesture: ScrollCoordinatorProps['main-thread:gesture'] = gesture
export const sheetScrollOnList: ListProps['main-thread:gesture'] = sheetRenderProps.scrollGesture
export const sheetRelations: SheetGestureRelations = {
  simultaneousWith: [gesture],
  waitFor: [gesture],
  continueWith: [gesture],
}

export const aggregateListGesture: AggregateListProps['main-thread:gesture'] = gesture
export const aggregateFeedListGesture: AggregateFeedListProps['main-thread:gesture'] = gesture
export const aggregateScrollViewGesture: AggregateScrollViewProps['main-thread:gesture'] = gesture
export const aggregateCoordinatorGesture: AggregateScrollCoordinatorProps['main-thread:gesture'] = gesture
export const aggregateSheetScrollOnList: AggregateListProps['main-thread:gesture'] = aggregateSheetRenderProps.scrollGesture
export const aggregateSheetRelations: AggregateSheetGestureRelations = {
  simultaneousWith: [gesture],
  waitFor: [gesture],
  continueWith: [gesture],
}

// @ts-expect-error A callback function does not implement the gesture protocol.
export const invalidCallback: ListProps['main-thread:gesture'] = () => {}
// @ts-expect-error An object without gesture methods is not a gesture.
export const invalidObject: FeedListProps['main-thread:gesture'] = {}
`,
    ],
  ])

  const options = {
    jsx: ts.JsxEmit.ReactJSX,
    jsxImportSource: '@lynx-js/react',
    module,
    moduleResolution,
    noEmit: true,
    skipLibCheck: true,
    strict: true,
    target: ts.ScriptTarget.ESNext,
    types: [],
  }
  const host = ts.createCompilerHost(options)
  const fileExists = host.fileExists.bind(host)
  const readFile = host.readFile.bind(host)
  host.fileExists = (file) => virtualFiles.has(file) || fileExists(file)
  host.readFile = (file) => virtualFiles.get(file) ?? readFile(file)

  const program = ts.createProgram([consumerPath], options, host)
  const diagnostics = ts.getPreEmitDiagnostics(program)
  if (diagnostics.length > 0) {
    throw new Error(
      `${label} gesture runtime consumer type check failed:\n${
        diagnostics.map((diagnostic) => formatDiagnostic(diagnostic)).join('\n')
      }`,
    )
  }
}

function checkSwiperConsumerTypes() {
  const consumerPath = path.join(
    packagesRoot,
    'lynx-ui',
    '__swiper-consumer__.tsx',
  )
  const source = `
import { forwardRef, useRef } from '@lynx-js/react'
import { Swiper, SwiperItem } from './dist/index.js'
import type { SwiperRef } from './dist/index.js'

interface Slide {
  title: string
}

export function Carousel() {
  const ref = useRef<SwiperRef>(null)
  const slides: Slide[] = [{ title: 'First slide' }]
  return <Swiper data={slides} itemWidth={240} ref={ref}>
    {({ item }) => <SwiperItem><text>{item.title.toUpperCase()}</text></SwiperItem>}
  </Swiper>
}

export const OtherComponent = forwardRef<string, { value: string }>(
  ({ value }, ref) => {
    if (ref && typeof ref !== 'function') ref.current = value
    return null
  },
)

// @ts-expect-error Importing Swiper must not supply application host fields.
export const hostWidth = lynx.__globalProps.screenWidth
`
  const options = {
    jsx: ts.JsxEmit.ReactJSX,
    jsxImportSource: '@lynx-js/react',
    module: ts.ModuleKind.ESNext,
    moduleResolution: ts.ModuleResolutionKind.Bundler,
    noEmit: true,
    skipLibCheck: true,
    strict: true,
    target: ts.ScriptTarget.ESNext,
    types: [],
  }
  const host = ts.createCompilerHost(options)
  const readFile = host.readFile.bind(host)
  host.readFile = (file) => file === consumerPath ? source : readFile(file)
  const program = ts.createProgram([consumerPath], options, host)
  const diagnostics = ts.getPreEmitDiagnostics(program)
  if (diagnostics.length > 0) {
    throw new Error(
      `Swiper consumer type check failed:\n${
        diagnostics.map((diagnostic) => formatDiagnostic(diagnostic)).join('\n')
      }`,
    )
  }
}

function checkResolution(packages, label, moduleResolution, module) {
  const program = ts.createProgram(
    packages.map(({ typesEntry }) => typesEntry),
    {
      allowJs: false,
      module,
      moduleResolution,
      noEmit: true,
      skipLibCheck: false,
      target: ts.ScriptTarget.ESNext,
    },
  )
  const diagnostics = ts.getPreEmitDiagnostics(program).filter((diagnostic) =>
    isRelevantDiagnostic(diagnostic, packages)
  )

  if (diagnostics.length > 0) {
    throw new Error(
      `${label} declaration resolution failed:\n${
        diagnostics.map((diagnostic) => formatDiagnostic(diagnostic)).join('\n')
      }`,
    )
  }
}

try {
  const { checkedPackages, failures } = inspectWorkspacePackageFiles(repoRoot, {
    checkDist: true,
  })
  if (failures.length > 0) {
    throw new Error(formatPackageFilesFailures(failures))
  }

  const packages = getPackageEntries()
  checkResolution(
    packages,
    'Bundler',
    ts.ModuleResolutionKind.Bundler,
    ts.ModuleKind.ESNext,
  )
  checkResolution(
    packages,
    'NodeNext',
    ts.ModuleResolutionKind.NodeNext,
    ts.ModuleKind.NodeNext,
  )
  checkGestureRuntimeConsumerTypes(
    'Bundler',
    ts.ModuleResolutionKind.Bundler,
    ts.ModuleKind.ESNext,
  )
  checkGestureRuntimeConsumerTypes(
    'NodeNext',
    ts.ModuleResolutionKind.NodeNext,
    ts.ModuleKind.NodeNext,
  )
  checkSwiperConsumerTypes()
  console.log(
    `Package type resolution and consumer checks passed for ${packages.length} packages (Bundler and NodeNext) and verified dist targets for ${checkedPackages.length} publishable packages.`,
  )
} catch (error) {
  console.error(error instanceof Error ? error.message : error)
  process.exitCode = 1
}
