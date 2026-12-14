// Copyright 2026 The Lynx Authors. All rights reserved.
// Licensed under the Apache License Version 2.0 that can be found in the
// LICENSE file in the root directory of this source tree.

import path from 'node:path'

import ts from 'typescript'

const compilerOptions = {
  jsx: ts.JsxEmit.Preserve,
  module: ts.ModuleKind.ESNext,
  moduleResolution: ts.ModuleResolutionKind.Bundler,
  noLib: true,
  types: [],
}

function isRelative(specifier) {
  return specifier.startsWith('./') || specifier.startsWith('../')
}

function resolveEntry(packageDir) {
  return ts.resolveModuleName(
    './src/index',
    path.join(packageDir, 'package.json'),
    compilerOptions,
    ts.sys,
  ).resolvedModule?.resolvedFileName
}

export function createApiTypeRenderer(components) {
  const entries = new Map(components.map(component => [
    component.packageName,
    resolveEntry(component.packageDir),
  ]))
  const program = ts.createProgram(
    [
      ...components.map(component => component.apiSourcePath),
      ...[...entries.values()].filter(Boolean),
    ],
    compilerOptions,
  )
  const checker = program.getTypeChecker()
  const printer = ts.createPrinter()
  const resolveAlias = symbol =>
    symbol?.flags & ts.SymbolFlags.Alias
      ? checker.getAliasedSymbol(symbol)
      : symbol

  return function renderApiTypes({ apiSourcePath, packageName }) {
    const source = program.getSourceFile(apiSourcePath)
    const entry = program.getSourceFile(entries.get(packageName) ?? '')
    const entrySymbol = entry && checker.getSymbolAtLocation(entry)
    const publicTypes = new Map(
      (entrySymbol ? checker.getExportsOfModule(entrySymbol) : [])
        .map(symbol => [symbol.name, resolveAlias(symbol)]),
    )
    const supportingTypes = new Set()
    const supportingImports = new Set()
    const edits = []
    const visitedSymbols = new Set()

    function collectType(symbol) {
      if (!symbol || visitedSymbols.has(symbol)) return
      visitedSymbols.add(symbol)
      for (const declaration of symbol.declarations ?? []) {
        if (
          declaration.getSourceFile() === source
          || supportingTypes.has(declaration)
        ) {
          continue
        }
        if (ts.isImportSpecifier(declaration)) {
          const statement = declaration.parent.parent.parent
          if (!isRelative(statement.moduleSpecifier.text)) {
            supportingImports.add(statement.getText())
            continue
          }
        }
        if (symbol.flags & ts.SymbolFlags.Alias) {
          collectType(resolveAlias(symbol))
          continue
        }
        if (
          !ts.isInterfaceDeclaration(declaration)
          && !ts.isTypeAliasDeclaration(declaration)
          && !ts.isEnumDeclaration(declaration)
        ) {
          continue
        }
        supportingTypes.add(declaration)
        function visit(node) {
          if (
            ts.isTypeReferenceNode(node)
            || ts.isExpressionWithTypeArguments(node)
          ) {
            collectType(
              checker.getSymbolAtLocation(node.typeName ?? node.expression),
            )
          }
          ts.forEachChild(node, visit)
        }
        visit(declaration)
      }
    }

    for (const statement of source.statements) {
      if (
        (!ts.isImportDeclaration(statement)
          && !ts.isExportDeclaration(statement))
        || !statement.moduleSpecifier
        || !isRelative(statement.moduleSpecifier.text)
      ) {
        continue
      }
      const bindings = ts.isImportDeclaration(statement)
        ? statement.importClause?.namedBindings
        : statement.exportClause
      if (
        !bindings
        || (!ts.isNamedImports(bindings) && !ts.isNamedExports(bindings))
      ) {
        throw new Error(
          `Expected named types in ${apiSourcePath}: ${statement.getText()}`,
        )
      }
      const publicNames = []
      for (const binding of bindings.elements) {
        const name = (binding.propertyName ?? binding.name).text
        const symbol = resolveAlias(checker.getSymbolAtLocation(binding.name))
        if (symbol?.declarations?.length && publicTypes.get(name) === symbol) {
          publicNames.push(
            binding.propertyName ? `${name} as ${binding.name.text}` : name,
          )
          continue
        }
        collectType(symbol)
        if (
          binding.name.text !== name
          || !symbol?.declarations?.some(declaration =>
            supportingTypes.has(declaration)
          )
        ) {
          throw new Error(
            `Cannot document ${name} from ${statement.moduleSpecifier.text} in ${apiSourcePath}`,
          )
        }
      }
      const keyword = ts.isImportDeclaration(statement) ? 'import' : 'export'
      const replacement = publicNames.length > 0
        ? `${keyword} type { ${publicNames.join(', ')} } from '${packageName}'`
        : ''
      const start = statement.getStart(source)
      const end = statement.getEnd()
      const trailingNewlines = replacement
        ? 0
        : /^\r?\n/.exec(source.text.slice(end))?.[0].length ?? 0
      edits.push([start, end + trailingNewlines, replacement])
    }

    let content = source.text
    for (const [start, end, replacement] of edits.reverse()) {
      content = content.slice(0, start) + replacement + content.slice(end)
    }
    const unresolved = ts.preProcessFile(content, true).importedFiles.find(
      entry => isRelative(entry.fileName),
    )
    if (unresolved) {
      throw new Error(
        `Unresolved API reference in ${apiSourcePath}: ${unresolved.fileName}`,
      )
    }
    return {
      content: content.trimEnd(),
      supportingTypes: [
        ...supportingImports,
        ...[...supportingTypes].map(declaration =>
          printer.printNode(
            ts.EmitHint.Unspecified,
            ts.factory.replaceModifiers(
              declaration,
              declaration.modifiers?.filter(modifier =>
                modifier.kind !== ts.SyntaxKind.ExportKeyword
              ),
            ),
            declaration.getSourceFile(),
          )
        ),
      ].join('\n\n'),
    }
  }
}
