# lynx-ui Examples

This directory (`apps/examples`) contains example applications for `lynx-ui` components. Each component's examples are contained within its own package in `apps/examples/src`.

## Directory Structure

```
apps/examples
├── Button # Example package for Button
├── Checkbox # Example package for Checkbox
├── ...
└── Switch
```

## Running Examples

We use `turbo` to run examples for specific components.

### 1. Identify the Package Name

First, find the package name for the component you want to run. You can check the `package.json` inside the component's example folder (`apps/examples/src/<Component>/package.json`).

Common pattern: `@lynx-example/lynx-ui-<component-name>`

**Examples:**

- Button: `@lynx-example/lynx-ui-button`
- Checkbox: `@lynx-example/lynx-ui-checkbox`

### 2. Run with Turbo

Run the development server for the specific example package using the following command from the root of the repository:

```bash
npx turbo watch dev --filter <package-name>
```

**Note:** We use `watch dev` to ensure that changes in dependencies (e.g., `packages/lynx-ui-button`) are watched and rebuilt automatically.

**Example:**

To run the **Button** examples:

```bash
npx turbo watch dev --filter '@lynx-example/lynx-ui-button'
```

## Troubleshooting

- **Package not found**: Ensure you are using the correct package name from the `package.json` file, not just the directory name.
- **Turbo errors**: Make sure you have installed dependencies in the root directory using `pnpm install`.

## Packing standalone examples

From the repository root, build the workspace and pack an example into a directory outside its generated staging area.

```bash
pnpm turbo build
pnpm --dir apps/examples/Button pack --out "$PWD/button.tgz"
```

The prepack hook creates a fresh `.publish/` directory from the package's `files` list.
It bundles local config helpers, resolves inherited TypeScript options and prepares the standalone manifest.
The published config uses the repository’s dprint formatting and omits the workspace bundle analysis plugin.
Edit the original example or shared config files. Packing replaces the generated directory.

Run `pnpm check:standalone-examples` after the workspace build to extract every example outside the repository,
install dependencies using local workspace tarballs, and typecheck and rebuild from source.
