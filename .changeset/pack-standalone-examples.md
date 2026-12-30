---
'@lynx-example/lynx-ui-button': patch
'@lynx-example/lynx-ui-checkbox': patch
'@lynx-example/lynx-ui-common': patch
'@lynx-example/lynx-ui-deferred-component': patch
'@lynx-example/lynx-ui-dialog': patch
'@lynx-example/lynx-ui-draggable': patch
'@lynx-example/lynx-ui-feed-list': patch
'@lynx-example/lynx-ui-form': patch
'@lynx-example/lynx-ui-input': patch
'@lynx-example/lynx-ui-input-otp': patch
'@lynx-example/lynx-ui-lazy-component': patch
'@lynx-example/lynx-ui-list': patch
'@lynx-example/lynx-ui-popover': patch
'@lynx-example/lynx-ui-radio-group': patch
'@lynx-example/lynx-ui-scroll-coordinator': patch
'@lynx-example/lynx-ui-scroll-view': patch
'@lynx-example/lynx-ui-sheet': patch
'@lynx-example/lynx-ui-slider': patch
'@lynx-example/lynx-ui-sortable': patch
'@lynx-example/lynx-ui-swipe-action': patch
'@lynx-example/lynx-ui-swiper': patch
'@lynx-example/lynx-ui-switch': patch
'@lynx-example/lynx-ui-tab-group': patch
'@lynx-example/lynx-ui-toast': patch
'@lynx-example/lynx-ui-tooltip': patch
'@lynx-example/lynx-ui-view-pager': patch
---

Make published `@lynx-example/lynx-ui-*` packages buildable and type-checkable standalone outside the `lynx-ui` monorepo by shipping self-contained `lynx.config.mjs` and `tsconfig.json` files and declaring missing TypeScript development dependencies.
