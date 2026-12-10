# @lynx-js/lynx-ui-tooltip

Tooltip 用于在控件旁显示简短提示。建议从主包 `@lynx-js/lynx-ui` 导入组件。

使用 `TooltipRoot`、`TooltipTrigger`、`TooltipPositioner` 和 `TooltipContent`
组合工具提示。Trigger 负责测量锚点，内部的 Button 负责更新 Root 的 `show` 状态。
可使用 `TooltipArrow` 指向锚点，也可使用 `TooltipMotionContent` 添加进退场动画。

参见[可运行示例](https://github.com/lynx-family/lynx-ui/tree/main/apps/examples/Tooltip)。
