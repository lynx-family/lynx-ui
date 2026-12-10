---
"@lynx-js/lynx-ui-swiper": patch
---

Keep Swiper's item inference and ref type on its own export. Importing Swiper no longer changes React's `forwardRef` overloads or adds `screenWidth` to the Lynx SDK's `GlobalProps`. Apps that relied on the added field can declare it in their own host types.
