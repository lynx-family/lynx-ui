# lynx-ui Agent Guidelines

This document provides context, conventions, and guidelines for AI agents working on the **lynx-ui** repository.

> **CRITICAL NAMING CONVENTION**: The name of this repository and project is **lynx-ui** (lowercase). **NEVER** use "Lynx UI", "Lynx-UI", or any other variation in documentation, comments, or output.

## Project Overview

**lynx-ui** is a UI component library for ReactLynx, built as a Monorepo using TurboRepo.

- **Framework**: React (Lynx bindings)
- **Language**: TypeScript
- **Runtime**: Node.js 24
- **Package Manager**: pnpm 10.33.2
- **Build System**: TurboRepo, Rslib

## Directory Structure

This repository follows a standard Monorepo structure. Understanding this is crucial for navigating and creating files correctly.

- **`packages/`**: The core of the library. Each UI component resides in its own package here.
  - Structure: `packages/lynx-ui-<component>/`
  - Key files per package:
    - `src/`: Source code (usually `index.tsx` and component files).
    - `package.json`: Dependency management.
    - `README.md`: Documentation.
  - Example: `packages/lynx-ui-button/` contains the Button component.

- **`packages/lynx-ui-composition/`** contains the private LynXML workspace.
  Use `@lynx-js/lynx-runtime` for page inputs, page flushes, and MTS/BTS
  messaging. Keep each factory in `index.js` and put all its pages in `examples/`.
  The build discovers `examples/basic.js` as the primary page and
  `examples/<kebab-case>.js` as additional pages. Put component-specific
  example helpers in `<component>/examples/shared/` and cross-component
  example helpers in the workspace’s `examples/shared/`. Only files directly
  under a component’s `examples/` are pages. Keep reusable behavior in
  the factory or its runtime modules and test the factory independently.
  The build rejects example imports in standalone factories and pages
  that omit their own component. Reuse styles and data from `apps/examples`
  without importing React or TSX entries. Build with
  `pnpm turbo build --filter=@lynx-js/lynx-ui-composition` and verify with
  `pnpm --filter @lynx-js/lynx-ui-composition test`. Check the generated pages
  in a LynXML-capable host against the corresponding ReactLynx examples.
- **`apps/examples/`**: Contains runnable examples for development and testing.
  - Authoring rules: [`apps/examples/CONTRIBUTING.md`](apps/examples/CONTRIBUTING.md).
  - Structure: `apps/examples/<Component>/<UseCase>/`
  - Key files per example:
    - `index.tsx`: The entry point for the example.
    - `index.css`: Styles for the example.
  - Example: `apps/examples/Button/Basic/` contains a basic usage example of the Button.

- **`luna/`**: The in-repo theming foundation (L.U.N.A) used by lynx-ui (tokens, styles, Tailwind preset, ReactLynx bindings).

## Development Workflow

### 1. Initial Setup

**ALWAYS** ensure dependencies are up to date.
Use Node.js 24 and pnpm 10.33.2, matching `.nvmrc`, `package.json`, and CI. Prefer Corepack so the pinned pnpm version from `packageManager` is used.

```bash
# Enable the package manager pinned by package.json
corepack enable

# Install dependencies
pnpm install
```

### 2. Creating a New Component

**NEVER** manually create a component directory. Always use the provided script to scaffold a new component to ensure correct structure and configuration.

```bash
pnpm make-new-component --create <component-name>
# Example: pnpm make-new-component --create toast
```

### 3. Developing and Reviewing Examples

Use this workflow to create, run, and review component examples.

1. **Create example (if missing)**:

   ```bash
   pnpm make-new-component --example <component-name>
   ```

   - Prefer importing public component APIs from `@lynx-js/lynx-ui` instead
     of `@lynx-js/lynx-ui-<component>` or `@lynx-js/lynx-ui-common`, unless a
     symbol is intentionally excluded from the aggregate entry.
   - When adding a new example under
     `apps/examples/<Component>/<UseCase>/`, ALWAYS register it in that
     component's sibling `lynx.config.mjs`. If the entry is missing, the
     example will not appear in the example app.
   - When adding examples for an existing component, follow that component's
     established example patterns. For a new component, use examples from
     components with similar behavior and layouts as references.
   - `@lynx-example/lynx-ui-*` packages are configured in a `fixed` Changesets
     group so they always release together at a single unified version; for an
     initial example package release, align its starting version with the
     existing example packages. Keeping example versions aligned reduces
     maintenance overhead and lets consumers identify examples from the same
     release batch by version.

2. **Run the dev server**:
   Check `apps/examples/README.md` or `package.json` in the example folder for the exact filter name. Typically:

   ```bash
   npx turbo watch dev --filter '@lynx-example/lynx-ui-<component-name>'
   ```

3. **Run the L.U.N.A Web preview**:
   Use
   [`luna/examples/luna-stage-basic`](luna/examples/luna-stage-basic/README.md)
   to review entries from `apps/examples/` together in device frames. Follow
   its README for the build and iteration workflow. This browser preview does
   not replace LynxExplorer or device validation for Native behavior.

Follow the
[`apps/examples` authoring guidelines](apps/examples/CONTRIBUTING.md) for the
complete source, interaction, layout, and styling conventions.

### 3.1 Example Theming With LUNA

Examples should use the in-repo LUNA theme foundation by default instead of ad-hoc hard-coded colors.

- Every stylesheet that directly references LUNA CSS variables must explicitly import `@lynx-js/luna-styles/index.css`; do not rely on transitive imports through another stylesheet.
- Apply a theme class at the example root. Available themes are `lunaris-dark`, `lunaris-light`, `luna-dark`, and `luna-light`.
- Prefer `lunaris-dark` as the default demo theme unless the example is specifically trying to show a neutral product-style surface, in which case `luna-dark` or `luna-light` is a better fit.
- Prefer semantic LUNA tokens over literal color values.
- When you need the exact token names or meanings, look them up in the in-repo `luna/` workspace and the imported LUNA styles source used by the example.
- Use token semantics rather than visual guesses. Choose surface, content, accent, backdrop, divider, or gradient roles based on purpose, then resolve the exact token from the source of truth in `luna/`.
- Put styles and local CSS variables shared by multiple examples under `apps/examples/<Component>/shared/`, using `base.css` for broadly reused foundations and purpose-specific filenames for subsets; each shared stylesheet must import `@lynx-js/luna-styles/index.css` directly.
- Define repeated literal colors once as semantically named local CSS variables, such as `--negative`, instead of duplicating the literal across example styles. Register shared files that declare non-LUNA variables in `extraTokenFiles` in `stylelint.config.cjs`.
- Account for device safe-area overlays at the stage boundary when the target viewport needs it. Lynx support for CSS safe-area `env()` values is not yet stable, so prefer explicit hard-coded padding unless the embedding host already owns the inset.
- After adding or editing demo CSS, run `pnpm check:luna-vars` from `lynx-ui-open-source` to verify every referenced CSS variable is known.
- Fix every `check:luna-vars` violation before handing off or submitting the demo change.
- When an example needs RTL support, set `direction: rtl` on the outer container and let descendants inherit it through CSS instead of duplicating directional styles on every node.

### 3.2 LUNA Source Builds

LUNA foundation packages under `luna/packages/` build from local source with Rslib/Rsbuild.

- Build LUNA packages from local source without shim synchronization scripts or installed upstream distributions; keep outputs, package exports, internal `workspace:*` dependencies, Turbo ordering, and CSS side-effect declarations aligned with the emitted `dist/**` files.

### 3.3 LUNA Design Foundation Examples

- Keep standalone examples for developing the LUNA design foundation and design language under `luna/examples/`, with explicit Turbo build dependencies for any generated assets they consume.

### 4. Build & Verify

Before submitting changes, ensure the project builds and passes checks.
**CRITICAL**: You MUST run `pnpm turbo build` to perform a full workspace build and ensure no compilation errors are introduced.

After changing component API documentation sources or the TypeDoc generator, run `pnpm genDoc`
after the full workspace build and commit every affected
`packages/lynx-ui-*/docs/APIReference*.mdx` files, including generated deletions. CI regenerates
these files and fails when the committed output is stale.

#### TypeDoc API references

- Keep component function signatures used only to type implementations beside their component
  exports. Keep implementation-only component aliases out of `src/types/index.docs.ts`.
- Keep `src/types/index.docs.ts` focused on documented public props, refs, events, and related
  types.
- Let the TypeDoc generator emit `## Component API` with the `#api` anchor for component parts and
  refs. When supporting types exist, emit a sibling `## Supporting Types` section with the
  `#api-supporting-types` anchor. Render entities under both sections at H3 with stable namespaced
  anchors. Label Properties and Events tables only when both groups exist; do not render those
  labels as headings.
- Do not add another API heading in downstream manually authored introduction fragments.
- Use primitive configuration to select and order entities, not to set heading depth.

The required `Done` check from the `Test` workflow must be reported for every pull request targeting
`main`, including documentation-only and changeset-only pull requests. Do not add pull request path
filters that can skip the entire workflow.

Use shallow checkouts for CI checks that only read the current revision. PR checks
that compare commits or tags can use `filter: blob:none` to fetch older files on
demand. Keep a full checkout for stable release versioning so changelog generation
has the historical files locally.

Build jobs in the shared build workflow use `lynx-ubuntu-26.04-xlarge`.
The checks that consume those build outputs use `lynx-ubuntu-26.04-medium`.

The `Test` build saves `.turbo/cache` with `lynx-infra/cache`. Jobs using
`common-test.yml` pass the key returned by the build so they can restore its outputs
when only failed jobs are rerun. Checks build locally on a cache miss. Bundle
analysis builds independently because `RSPEEDY_BUNDLE_ANALYSIS=1` changes the task hashes.

```bash
# Build all packages
pnpm run build

# Regenerate committed component API references
pnpm genDoc

# Verify the aggregate lynx-ui entry re-exports the expected package surface
pnpm check:exports

# Verify demo CSS variables
pnpm check:luna-vars

# Run all checks (format, lint, manypkg, sherif)
pnpm check:all
```

**Additional Verification Tools**:

- **`pnpm check:manypkg`**: Checks for dependency mismatches in the monorepo.
- **`pnpm check:sherif`**: Lints `package.json` files for potential issues using Sherif.
- **`pnpm check:exports`**: Verifies that `@lynx-js/lynx-ui` re-exports the expected public surface from included sub-packages.
- **`pnpm check:package-files`**: Verifies publishable workspace package `files` arrays, required metadata, entry coverage, and source test exclusions.
- **`pnpm check:package-readmes`**: Verifies that every package under `packages/` has a `README_zh.md`.
- **`pnpm spell`**: Runs CSpell to check for spelling errors.

## Publishing

Stable releases are automated by [publish.yml](.github/workflows/publish.yml)
on `main`. Changesets creates or updates a release PR; after that PR is
merged, the workflow packs and publishes packages using npm Trusted Publishing.

- Keep build and pack jobs separate from npm publishing permissions.
- Prevent stale workflow runs from overwriting the release PR or publishing outdated packages.
- Keep `@lynx-example/lynx-ui-*` packages in one `fixed` Changesets group so
  releasing any matching example package updates all `@lynx-example/lynx-ui-*`
  packages together to the same version.
- Use `pnpm bootstrap:package` only for initial npm placeholder publishes
  before Trusted Publishing is configured.

## Coding Standards

### Headless UI Principles

This library follows the **Headless** pattern, focusing on logic, state management, and accessibility while remaining unstyled by default.

- **Separation of Concerns**: Components provide the logic (state, event handling) but minimal styling.
- **Composition**: Use sub-components (e.g., `Checkbox` + `CheckboxIndicator`) to allow flexible layout and styling.
- **State via Context**: Share state between parent and child components using React Context (e.g., `CheckboxContext`).
- **Render Props / Children**: Support `children` as a function (render props) or standard children to pass state down for dynamic styling.
- **Styling API**: Provide `className` and `style` props on all components to allow users to apply their own design system (or L.U.N.A tokens).
- **State Variants**: Expose interactive state through documented `ui-*` variants, typed with a `<Component>UIVariants` interface, on the affected nodes. Treat these variants as the single state-styling contract: do not add parallel BEM state classes or state-specific style/class name props. Keep `className` and `style` for base styling, and use composition or render props when consumers need custom internal visuals.

### General

- **TypeScript**: Use strict typing. Avoid `any`.
- **Type Naming**: Interfaces and type aliases must use PascalCase (for example, `UseRefreshOptions`, not `useRefreshOptions`), including internal hook/helper types.
- **Side Effects**: Component packages must declare `"sideEffects": false` in `package.json`, including packages that import component styles. Do not add CSS glob allowlists to `sideEffects`.
- **Comments**: All code comments **MUST** be written in English.
- **Functional Components**: Use React Functional Components with Hooks.
- **Controlled & Uncontrolled Modes**: We encourage all interactive components to support both **controlled** and **uncontrolled** modes. This provides flexibility for users who want to manage state externally (controlled) or let the component manage its own internal state (uncontrolled). Typically, you should provide a `value` (or `show`, etc.) prop for the controlled mode, and a `defaultValue` (or `defaultShow`, etc.) prop for the uncontrolled mode.
  - **Example**:
    ```tsx
    // Popover.tsx
    function PopoverRoot(props) {
      const { show, defaultShow = false, onVisibleChange, children } = props

      // Determine mode
      const isControlled = show !== undefined

      // Internal state for uncontrolled mode
      const [uncontrolledShow, setUncontrolledShow] = useState(defaultShow)

      // The actual value used for rendering
      const actualShow = isControlled ? show : uncontrolledShow

      // Internal handler to trigger state updates
      const handleVisibleChange = (visible: boolean) => {
        if (isControlled) {
          onVisibleChange?.(visible)
        } else {
          setUncontrolledShow(visible)
        }
      }

      // Pass `actualShow` and `handleVisibleChange` to children via Context...
    }
    ```
- **Explicit Props Spreading**: We DO NOT recommend components blindly spreading all raw props (`...rest`) to the underlying view. Instead, use a dedicated prop (e.g., `buttonProps`, `wrapperProps`) to pass raw element properties. This prevents unexpected behavior, avoids polluting the component API surface, and explicitly declares intent.
  - **Bad**:
    ```tsx
    // App.tsx
    <Button style={...} className={...} onTap={...} force-can-scroll={true} />

    // Button.tsx
    function Button(props) {
       const { style, className, onTap, ...rest } = props
       return (
         <view style={style} className={className} onTap={onTap} {...rest} />
       )
    }
    ```
  - **Good**:
    ```tsx
    // App.tsx
    <Button style={...} className={...} onTap={...} buttonProps={{ 'force-can-scroll': true }} />

    // Button.tsx
    function Button(props) {
       const { style, className, onTap, buttonProps } = props
       return (
         <view style={style} className={className} onTap={onTap} {...buttonProps} />
       )
    }
    ```
- **File Headers**: All source files must include the copyright header (checked by Rslint):

  ```typescript
  // Copyright 2026 The Lynx Authors. All rights reserved.
  // Licensed under the Apache License Version 2.0 that can be found in the
  // LICENSE file in the root directory of this source tree.
  ```

### Styling

- Use `clsx` for conditional class names.
- Follow the existing pattern of separating styles into `.css` files or using Tailwind if configured in the specific package.
- Component classes must use the `.lynx-ui-<package>__<lowercase-kebab-name>` namespace. Do not add generic global selectors such as `.container` or `.text`.
- Respect the L.U.N.A design tokens.

### Main Thread Script (MTS)

Main Thread Script allows executing JavaScript on the main thread. It is often used for gesture handling and animations to achieve native-like performance by avoiding communication overhead between threads.

- **Usage**:
  - Use `'main thread'` directive at the beginning of the function.
  - Use `main-thread:` prefix for event handlers (e.g., `main-thread:bindtap`).
  - Use `runOnMainThread` to invoke MTS functions from the background thread.
  - Use `runOnBackground` to call background functions from MTS.
  - Follow the [main-thread ref lifetime guide](CONTRIBUTING.md#main-thread-ref-lifetimes).
    Store only the data needed for the next operation. Copy coordinates and
    timestamps out of events. For elements, worklet callbacks, subscriptions, and keyed
    registrations, identify the owner and release path. Check both ordinary
    ref rebinding and unmount during an interaction.
  - Resolve members of nullable objects before capturing them in a worklet.
    The compiler can read captured members eagerly when creating the worklet,
    before optional chaining or conditions inside its body can guard them.
    Capture the resolved optional value instead.
  - Do not mutate a `MainThreadRef` or motion value captured through React context
    from a nested descendant worklet when another component must observe the
    change. For a main-thread event hot path, perform the mutation directly in
    the registered event worklet; otherwise, expose a background-thread command
    from the component that owns the state and let an owner-defined worklet
    perform the main-thread mutation. Keep element refs and main-thread flags
    local when only one component uses them.

  ```typescript
  // Example: Handling a tap on the main thread
  <view
    main-thread:bindtap={(event) => {
      'main thread'
      console.log('Tapped on main thread', event)
      // Perform animations or state updates on main thread
    }}
  />
  ```

### Linting & Formatting

This project uses **Rslint** for JavaScript and TypeScript linting, a JSONC-capable lint check (`pnpm lint:json`) for JSON files, and **dprint** for formatting.
The JSON check runs `eslint-plugin-jsonc` and CSpell through ESLint's API because Rslint does not support the JSONC parser.

Lint infrastructure lives in `tools/lint/`: the shared configuration factory,
JSON runner, typed-project base, and changed-file checker. Repository entry
points delegate to those helpers. See `tools/lint/README.md` for caller options.

Keep the explicit lint project (`tools/lint/tsconfig.json`) aligned with its
JavaScript, test, and tooling scopes. Package build
projects exclude tests and usually exclude JavaScript; without matching project
information, type-aware rules can silently skip these files. Validate lint-rule
migrations with both violation and valid-code fixtures, not only a green lint run.
The local compatibility plugin preserves Biome's complex-array spelling policy;
do not replace it with a stricter native array mode without checking valid cases.
When adding an ordinary React workspace, include it in the dependency-check
scope in `tools/lint/config.mjs`; ReactLynx's custom stable callbacks are not covered
by that React-only compatibility scope.

Consumers with other directory layouts must configure `sourceFiles`,
`sourceIgnores`, `toolingFiles`, `toolingIgnores`, and `testFiles` in the shared
factory and include those files in their lint project. Run
`node --test tools/lint/*.test.mjs` after changing shared lint infrastructure.

- Run checks: `pnpm check`
- Run all lint checks: `pnpm lint`
- Check changed files without writing: `pnpm check:changed`. Use
  `pnpm fix:changed` to apply fixes.
- Fix issues: `pnpm fix:all`

### Documentation & Markdown

- **Markdown Lint**: Ensure all `.md` and `.mdx` files adhere to standard Markdown linting rules.
  - Use correct heading hierarchy (h1 -> h2 -> h3).
  - Ensure blank lines around block elements (lists, code blocks, etc.).
  - No trailing spaces.
  - Use valid relative links for internal references.
  - **Unordered list indentation**: Use 2 spaces for indentation (MD007).
- **Formatting**: Markdown files are formatted using `dprint`. Run `pnpm format` (or `pnpm fix:all`) to format.

### Testing

- Use **Vitest** with **ReactLynx Testing Library** (`@lynx-js/react/testing-library`) for component, hook, and worklet tests in ReactLynx packages (`packages/*` and `apps/examples`).
- Configure ReactLynx package Vitest configs with `vitestBaseConfig` from `tools/configs/vitestBaseConfig.ts`. It registers `vitestTestingLibraryPlugin()` from `@lynx-js/react/testing-library/plugins`, sets up the dual-thread `LynxTestingEnv`, compiles JSX snapshots and `'main thread'` worklet functions in `MIXED` mode, and aliases workspace `@lynx-js/lynx-ui-*` packages to their source entries.
- Do not mock `@lynx-js/react`, `@lynx-js/react/jsx-runtime`, or hand-roll hook or compiler harnesses. Use `render`, `renderHook`, `fireEvent`, and `act` from `@lynx-js/react/testing-library` so tests run against the real ReactLynx runtime and dual-thread element tree.
- Exercise `'main thread'` worklet functions through the real worklet runtime: trigger `main-thread:bind*` handlers with `fireEvent`, or call `'main thread'` functions through `await runOnMainThread(fn)(...)` after mounting a page with `render(...)` or `renderHook(...)`. Use `runOnBackground` inside test worklet functions to notify background spies, and mark mocked main-thread module functions with `'main thread'` so they survive cross-thread serialization.
- When calling `rerender(...)` to verify hook or instance stability, build the initial and updated elements from the same JSX helper or component so ReactLynx reuses the same compiled snapshot type instead of remounting.
- Spy on `NodesRef.prototype.invoke` (via `Object.getPrototypeOf(lynx.createSelectorQuery().selectUniqueID(0))`) for unimplemented native UI methods such as `boundingClientRect` instead of replacing `globalThis.lynx`. Mutate `SystemInfo` fields directly when testing platform or SDK branches; importing `@lynx-js/react/testing-library` runs `cleanup()` and `lynxTestingEnv.reset()` automatically after each test.
- Keep non-ReactLynx workspaces (such as Web React packages under `luna/packages/*` and Node tooling under `tools/*`) on their native Vitest or `node --test` setups.
- Test files should be located alongside source files or in a `__tests__` directory (follow existing pattern).
- Run tests: `pnpm test`. The root command uses `vitest.workspace.json` to collect package-level Vitest configs.
- When adding tests for a package, add or update that package's `vitest.config.ts` using `vitestBaseConfig` so root `pnpm test` includes it.
- Add a package-level `test` script only when that package has tests or intentionally delegates to an external test config.

## Contribution Rules

1. **Changesets**: All changes that affect package versions must include a changeset (`pnpm changeset`).
   Changesets must not target workspace packages with `"private": true`. Remove private package entries before submission, or make the package publishable when it must be versioned and tagged.
   Release coverage runs only on PRs from `changeset-release/main`. It compares
   the source snapshot on `main` with the latest tagged release on main's
   first-parent history, then requires a version bump in the release PR for each
   changed publishable package under `packages/`, `apps/examples/`, and
   `luna/packages/`. It ignores documentation, tests, and JavaScript/TypeScript
   comment or formatting changes; public type changes still need coverage.
   Fetch complete history and tags before running
   `pnpm check:changesets-coverage --ref <source-sha> --release-ref <release-sha>`.
   Use `--since <release-ref>` to select an explicit release baseline. Missing
   coverage blocks the release PR, not its creation or ordinary PRs. Add missing
   changesets to `main` and let the release workflow regenerate the release PR.
   The check covers only the current release window; it does not carry uncovered
   changes forward from earlier releases or maintain no-release exemptions.
2. **Toolchain Updates**: Keep `.nvmrc`, `package.json` `engines`/`packageManager`, `pnpm-lock.yaml`, and GitHub Actions `actions/setup-node` versions aligned when changing Node.js or pnpm.
3. **Pull Request Titles**: Pull request titles **MUST** use a Conventional Commits style prefix that starts the title, such as `fix(swiper): preserve release velocity on Android`.
   Do not prepend labels like `[codex]` before the release type, because the semantic PR check parses the type from the beginning of the title.
   Use one of the repository's allowed types, such as `fix`, `feat`, `docs`, `refactor`, `perf`, `test`, `build`, `ci`, `chore`, `revert`, `release`, or `security`.

## Documentation Maintenance

Documentation should be treated as code. While AI can draft updates, humans must verify them to ensure strategic alignment.

When creating or updating component docs with runnable examples, record the
affected demos in LynxExplorer on a physical device. Use `agent-lynx sandbox`
to lease a device if needed. Follow the
[cover README's device recommendations](tools/example-covers/README.md#recommended-usage)
and process the recordings with `tools/example-covers/process_covers.sh`
using the matching `--device` preset. Upload the processed recordings to the
documentation CDN and embed them in the docs using their immutable HTTPS URLs.

1. **Event-Driven Updates**: Update `AGENTS.md` immediately when:
   - A new architectural pattern is adopted.
   - A build tool or workflow changes.
   - A recurring bug is found that could be prevented by better context.
2. **Component Skills (`SKILL.md`)**:
   - **Drafting**: Ask AI to summarize the component's usage and pitfalls after implementation.
   - **Refining**: Humans must review the "Prompt Formula" to ensure it aligns with the team's mental model.
3. **Scope of `AGENTS.md`**:
   - Keep `AGENTS.md` focused on repository workflow, build, verification, and contribution guidance.
   - Do not add component-specific usage, prop documentation, examples, or design guidance to `AGENTS.md`; put that information in the component README, typedoc comments, examples, or component `SKILL.md`.
4. **Package README Scope**:
   - Keep package `README.md` files high-level. They should describe purpose, installation, component structure, and point readers to examples or API docs.
   - Treat component structure snippets as anatomy diagrams, not runnable examples. Show public parts, nesting, render-prop shape, required intrinsic structural nodes, and required node-valued props that represent distinct structural slots. Omit concrete example content, optional extension slots, and props that only provide arbitrary instance values, state, callbacks, behavior, layout, styling, or accessibility setup, even when those props are required by the type. Use `{/* Your content */}` only to expose the children slot of a single-part component; multi-part anatomy should rely on its component topology. Retain a prop when it determines the composition topology, repeated-part count, or child-to-parent identity binding being shown.
   - Do not turn package READMEs into step-by-step usage manuals by appending narrow usage rules or behavioral footnotes for every change.
   - Put detailed behavior guidance, caveats, and prompt-oriented instructions in typed API docs, examples, component `SKILL.md`, or `AGENTS.md` when that context is the better fit.
5. **Code Review**:
   - Documentation changes must be included in the same Pull Request as the code changes.
   - Reviewers should verify that `AGENTS.md` and `SKILL.md` accurately reflect the code changes.

## Automation & Tooling

1. **Review Suggestions**: For small documentation fixes within the PR diff, use [Suggested Changes](https://docs.github.com/en/pull-requests/collaborating-with-pull-requests/reviewing-changes-in-pull-requests/incorporating-feedback-in-your-pull-request) to allow one-click commits.
2. **Label-Triggered Updates**: Consider setting up a GitHub Action that listens for a specific label (e.g., `bot:update-docs`). When applied, the Action runs scripts to analyze the codebase and push updates to `AGENTS.md` automatically.
3. **AI Code Review**: Configure tools like **CodeRabbit** to specifically check for `AGENTS.md` compliance. Add custom instructions to the AI bot to flag missing documentation updates.
