# @lynx-js/lynx-ui-sheet

A directional Sheet component for ReactLynx. It supports bottom-sheet and side-drawer semantics with drag interactions and snap point primitives.

## Installation

We strongly recommend installing and using this component through the main `@lynx-js/lynx-ui` package:

```bash
# pnpm (recommended)
pnpm add @lynx-js/lynx-ui

# npm
npm install @lynx-js/lynx-ui

# yarn
yarn add @lynx-js/lynx-ui
```

_(If necessary, you can still install the standalone package via `pnpm add @lynx-js/lynx-ui-sheet`)_

## Usage

The `lynx-ui-sheet` follows a headless composition pattern. You can control its visibility via a `ref` and define its behavior using properties like `side`, `enableRTL`, `snapPoints`, and `initialSnap`.

[View Full Examples](https://github.com/lynx-family/lynx-ui/tree/main/apps/examples/Sheet)

## Component Structure

The `Sheet` component is composed of several specialized sub-components to give you full control over the layout and styling.

```tsx
<SheetRoot>
  <SheetView>
    <SheetBackdrop />
    <SheetContent>
      <SheetHandle />
    </SheetContent>
  </SheetView>
</SheetRoot>
```

- **`SheetRoot`**: The root container that manages the state, side, logical RTL resolution, snap points, and drag logic.
- **`SheetView`**: The viewport container for the sheet components.
- **`SheetPositioner`**: An optional local viewport that can wrap the backdrop and content together or sit as a sibling of `SheetBackdrop`.
- **`SheetBackdrop`**: The dimmed overlay behind the sheet. Can be configured to close the sheet on tap.
- **`SheetContent`**: The actual sliding panel that contains your content.
- **`SheetNestedScrollContent`**: A replacement for `SheetContent` that coordinates
  sheet dragging with nested native scrolling.
- **`SheetScrollViewContent`**: A native scroll-view backend for a bottom Sheet
  with fixed stops, a single scrolling body, and an optional pinned header.
- **`SheetBody`**: An optional safe-area body region inside the panel that stays within local viewport insets while preserving a constant child hierarchy.
- **`SheetFooter`**: An optional measured action region pinned to the visible bottom sheet.
- **`SheetHandle`**: (Optional) A draggable visual indicator (usually a small bar) at the top of the sheet content.

## About @lynx-js/lynx-ui

This component is part of `@lynx-js/lynx-ui`, a headless UI library officially maintained by the Lynx team, provided as a reference for building flexible, universal, and high-performance ReactLynx components.

## License

[**lynx-ui**](https://github.com/lynx-family/lynx-ui) is [**Apache License 2.0**](./LICENSE) licensed.
