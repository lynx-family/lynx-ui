# Contributing to lynx-ui

Thank you for your interest in contributing to lynx-ui!

## Prerequisites

- **Node.js**: >= 24.0.0
- **pnpm**: 10.33.2

  > Use Corepack so the pinned pnpm version from `package.json` is used: `corepack enable`

## Repository Structure

This repository includes the shared theming foundation in-repo.

- **`luna/`**
  Contains L.U.N.A (tokens, theming, styles, Tailwind preset, ReactLynx bindings, etc.)

## Setup Guide

1. **Clone the repository:**

   ```bash
   git clone https://github.com/lynx-family/lynx-ui.git
   cd lynx-ui
   ```

2. **Install dependencies:**

   ```bash
   corepack enable
   pnpm install
   ```

3. **Build the project:**

   ```bash
   pnpm build
   ```

## Development Workflow

### Component Development

Each component is located in `packages/<component-name>` and typically follows this structure:

- `src`: Component source code
- `types`: Type definitions (`index.d.ts`, `index.docs.d.ts`)
- `README.md`: Component documentation

#### Creating a New Component

To scaffold a new component with the correct structure and configuration, run:

```bash
pnpm make-new-component --create <component-name>
# Example: pnpm make-new-component --create toast
```

This will create a new package in:

```
packages/lynx-ui-<component-name>
```

### Running Examples

To visualize and test your changes, you should run the component examples.
Verify the specific example package name in:

```
apps/examples/src/<Component>/package.json
```

1. **Create example files:**

   ```bash
   pnpm makeNewComponent --example <component-name>
   # Example: pnpm makeNewComponent --example toast
   ```

2. **Run the example:**
   For detailed instructions on how to find the package name and run specific examples, please refer to
   [apps/examples/README.md](apps/examples/README.md).

   ```bash
   # Example: Run button examples
   npx turbo watch dev --filter '@lynx-example/lynx-ui-button'
   ```

#### Publishing Examples to the Website

Each component's example code is maintained in this repository and published as a standalone npm package
named `@lynx-example/lynx-ui-<component-name>`:

- Example packages are released together with the component, and every release **requires a changeset**.
- After a release, the corresponding example version in the
  [lynx-website](https://github.com/lynx-family/lynx-website) repository must be **updated manually**.

The lynx-website site uses the `GO` component to render example code. The associated content lives at:

```
sharedDocs/introDocs/lynx-ui-<component-name>/Introduction.mdx
```

> **Note**: Make sure the stable version of `@lynx-example/lynx-ui-<component-name>` has been published
> **before** updating the example code and related docs in the lynx-website repository, to avoid
> referencing a version that does not yet exist on the registry.

### Main-thread ref lifetimes

**Keep the smallest value the next operation needs. Give every retained
resource an owner and a release point.** A `useMainThreadRef` value can outlive
the component that created it. An event can point back to its target, and a
worklet can capture other functions and background callbacks. Those callbacks
can keep the original ref alive across threads even after the view disappears.

For example, a drag calculation needs a starting point. Copy the coordinates
while handling the event so the ref cannot keep the event's target alive.

```tsx
const start = useMainThreadRef<{ x: number, y: number } | null>(null)

function rememberStart(event: MainThread.TouchEvent) {
  'main thread'
  const point = event.touches[0]
  if (point) start.current = { x: point.pageX, y: point.pageY }
}
```

Use the lifetime of the stored value to decide when to release it.

| Stored value                             | What to check in review                                                                                                                                            |
| ---------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Numbers, flags, plain measurements       | Reset when the interaction requires it. These values need no special memory cleanup.                                                                               |
| Event data                               | Copy the fields used later. A shallow spread can still retain targets or nested event objects.                                                                     |
| Element                                  | Prefer a direct `main-thread:ref`. A callback must propagate detachment to every strong copy, including parent registries.                                         |
| Node identity                            | Use a stable primitive ID when available or a weak key for an object. A cache must recognize a replacement node and allow the previous one to be collected.        |
| Worklet or controller                    | Follow captured functions through to their refs and background callbacks. Release the registration on replacement or owner unmount if it can keep the owner alive. |
| Subscription, animation, timer, or frame | Unsubscribe or cancel owned work on replacement and teardown. Release saved callbacks and ignore late completions. Only dispose resources owned by this component. |
| Keyed child registration                 | Remove stale entries when children leave or change keys. Guard against late cleanup deleting a newer registration for the same key.                                |

A ref callback can receive `null` and then the same node during a render.
Clear the live element on detach and restore it on attach. Keep any identity
needed across that gap separately. For a callback shared by multiple attached
nodes, release it when the last user detaches or when its owner unmounts.
Run main-thread cleanup in the owning worklet. If cleanup starts in a React
effect, schedule it on the main thread and capture only the state it needs.

#### Checking a suspected leak

1. Exercise the interaction that writes the ref. Include cancellation,
   unmount during the interaction, same-node rebinding, and node replacement
   where applicable. Check that remounting still works.
2. Repeat the interaction on one page with a fixed amount of content. Compare
   against a control that changes only the suspected reference. Keep the
   parent mounted when testing a child registry.
3. After animations and queued work settle, compare several rounds. On Web,
   collect both the page and the background worker when possible. Avoid
   keeping element handles in the test. Inspect detached nodes and retained
   worklet contexts or refs separately. A flat DOM count can hide retained callbacks.
4. Trace what keeps an old instance reachable. Check whether counts level
   off after more renders and collection. Verify native behavior separately
   before making a platform-wide claim. Keep runtime internals in diagnostic
   probes and use observable behavior for regression tests.

## Code Quality

- **Linting & Formatting**

  ```bash
  pnpm check
  pnpm fix:all
  ```

- **Check Changed Files**

  ```bash
  # Check only changed files
  pnpm check:changed

  # Check changed files with auto-fix (use with care)
  pnpm check:changed:unsafe
  ```

- **Testing**

  ```bash
  pnpm test
  ```

## Documentation

Publishing docs for a newly developed component is part of the component's delivery process.

The lynx-ui website is served at [lynxjs.org/lynx-ui](https://lynxjs.org/lynx-ui/), with its source code
hosted in the [lynx-website](https://github.com/lynx-family/lynx-website) repository. This repository
(lynx-ui) only maintains **per-component documentation fragments**; the full website content is
organized and updated in lynx-website.

### Component README

The top-level component description lives in:

```
packages/<component-name>/README.md
```

### Generated Docs

In addition to the hand-written `README.md`, each component ships a `docs/` directory that is consumed
by the website:

```
packages
└── lynx-ui-<component-name>
    ├── README.md                 # Component description (hand-written, source of truth)
    └── docs
        ├── README.mdx            # English docs
        ├── README.zh.mdx         # Chinese docs
        └── APIReference.mdx      # API reference
```

How each file is maintained:

- **`README.mdx` / `README.zh.mdx`**: English / Chinese component docs. The description sections are
  generated from `README.md` and `README.zh.md` respectively, so **you should not hand-edit the
  description paragraphs inside the mdx files**.
- **`APIReference.mdx`**: API reference generated from `src/types/index.d.ts`. After changing type
  definitions, regenerate the reference from the repository root:

  ```bash
  # Generate all docs
  pnpm genDoc

  # Generate docs for specific components
  pnpm genDoc lynx-ui-dialog lynx-ui-button
  ```

### Syncing with lynx-website

The lynx-website build depends on the **latest `main` branch** of this repository, so:

- Documentation updates are automatically synced to lynx-website **after the change is merged into
  `main`**.
- Every time lynx-website runs `pnpm install`, it pulls the component docs into its
  `sharedDocs/packageDocs` directory and extracts component descriptions from `README.md` /
  `README.zh.md`. **No manual intervention is required.**

## Pull Request Guidelines

### Commits & Merge Strategy

- **One Commit per PR (after merge)**
  Pull Requests are expected to be **squash-merged** into the main branch.

  - You may use multiple commits during development.
  - The final merged PR **must result in a single commit** on the target branch.

- **Conventional Commits**
  Please follow the [Conventional Commits](https://www.conventionalcommits.org/) specification
  for commit messages (the final squashed commit).

- **Changesets**
  We use Changesets for versioning.
  Please add a changeset for any user-facing change:

  ```bash
  pnpm changeset
  ```

### Versioning

- **Snapshot Versions**
  After a PR is merged, CI will automatically publish a snapshot (canary) version
  (e.g. `@lynx-js/lynx-ui-button-canary`) for testing and verification.

## License

By contributing to lynx-ui, you agree that your contributions will be licensed under the
[Apache-2.0 License](./LICENSE).
