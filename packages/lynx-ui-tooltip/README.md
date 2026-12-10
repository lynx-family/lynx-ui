# @lynx-js/lynx-ui-tooltip

Tooltip displays a short hint next to a control. Use it through the main
`@lynx-js/lynx-ui` package.

Compose `TooltipRoot`, `TooltipTrigger`, `TooltipPositioner`, and `TooltipContent`.
The trigger measures the anchor. Use a Button inside it to update the root's
`show` state. Add `TooltipArrow` to point at the anchor or use
`TooltipMotionContent` for entry and exit animations.

See the [runnable examples](https://github.com/lynx-family/lynx-ui/tree/main/apps/examples/Tooltip).
