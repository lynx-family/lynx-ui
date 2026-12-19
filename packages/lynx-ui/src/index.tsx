// Copyright 2026 The Lynx Authors. All rights reserved.
// Licensed under the Apache License Version 2.0 that can be found in the
// LICENSE file in the root directory of this source tree.

// Aggregate re-exports for lynx-ui open-source packages.
// Excludes lynx-ui-overlay and lynx-ui-presence.

// common (hooks, utils, const, reactive)
export {
  // hooks
  useUnmount,
  useGlobalEventListener,
  useLatest,
  useRegisteredEvents,
  useMemoizedFn,
  usePrevious,
  supportUsePreCommit,
  usePreCommit,
  useFirstRender,
  useJSFirstRender,
  useLepusFirstRender,
  usePersistCallback,
  useThrottle,
  // utils
  get,
  noop,
  lynxSDKVersionStringToNumber,
  mtsLynxSDKVersionStringToNumber,
  nativeLynxSDKVersionGreaterThan,
  nativeLynxSDKVersionLessThan,
  mtsNativeLynxSDKVersionLessThan,
  InvokeRejectError,
  setNativePropsByRef,
  setNativePropsById,
  setNativeProps,
  invokeByRef,
  invokeById,
  invoke,
  getRectByRef,
  getRootRect,
  getRectById,
  getRect,
  selectorMT,
  convertOverlayMode,
  convertToPx,
  screenWidth,
  screenHeight,
  interpolate,
  interpolateJS,
  renderContentWithExtraProps,
  delayFrames,
  getEventDetail,
  mainThreadifyEventsMapping,
  // const
  ExposureEventsMapping,
  LayoutEventsMapping,
  ScrollEventsMapping,
  TouchEventsMapping,
  // reactive fns
  useReactiveValue,
  useReactiveValueEvent,
  updateReactiveValue,
  useReactiveValueChange,
  // react-use re-exported by common
  useMainThreadImperativeHandle,
} from '@lynx-js/lynx-ui-common'
export type {
  ReactiveValueOptions,
  ReactiveValueAPI,
  ReactiveValueType,
  Subscriber,
  Unsubscribe,
  EventDetailWithLayout,
} from '@lynx-js/lynx-ui-common'

// button
export { Button, ButtonContext } from '@lynx-js/lynx-ui-button'
export type { ButtonProps } from '@lynx-js/lynx-ui-button'

// calendar
export {
  Calendar,
  CalendarCaption,
  CalendarHeader,
  CalendarMonth,
  CalendarMonths,
  CalendarNavButton,
  CalendarWeekdays,
  addCalendarMonths,
  buildCalendarMonthPage,
  formatCalendarDateKey,
  formatCalendarMonthKey,
  getCalendarMonthIndex,
  getCalendarWeekdays,
  normalizeCalendarDate,
  normalizeCalendarWindowSize,
  startOfCalendarMonth,
} from '@lynx-js/lynx-ui-calendar'
export type {
  CalendarCaptionProps,
  CalendarClassNames,
  CalendarDateLike,
  CalendarDayInfo,
  CalendarDayStyle,
  CalendarHeaderProps,
  CalendarMonthChangeSource,
  CalendarMonthPage,
  CalendarMonthProps,
  CalendarMonthsProps,
  CalendarNavButtonProps,
  CalendarProps,
  CalendarRenderProps,
  CalendarViewPagerChangeEvent,
  CalendarViewPagerItemProps,
  CalendarViewPagerProps,
  CalendarWeekdayIndex,
  CalendarWeekdayInfo,
  CalendarWeekdaysProps,
} from '@lynx-js/lynx-ui-calendar'

// checkbox
export { Checkbox, CheckboxIndicator } from '@lynx-js/lynx-ui-checkbox'
export type {
  CheckboxProps,
  CheckboxIndicatorProps,
} from '@lynx-js/lynx-ui-checkbox'

// deferred-component
export { DeferredComponent } from '@lynx-js/lynx-ui-deferred-component'
export type {
  DeferredComponentProps,
  DeferredComponentRef,
} from '@lynx-js/lynx-ui-deferred-component'

// dialog
export {
  DialogView,
  DialogRoot,
  DialogContent,
  DialogTrigger,
  DialogClose,
  DialogBackdrop,
} from '@lynx-js/lynx-ui-dialog'
export type {
  DialogBackdropProps,
  DialogContentProps,
  DialogRootProps,
  DialogTriggerProps,
  DialogCloseProps,
  DialogViewProps,
} from '@lynx-js/lynx-ui-dialog'

// draggable
export {
  Draggable,
  DraggableRoot,
  DraggableArea,
} from '@lynx-js/lynx-ui-draggable'
export { useDraggable } from '@lynx-js/lynx-ui-draggable'
export type {
  DraggableProps,
  DraggableAreaProps,
  DraggableRef,
} from '@lynx-js/lynx-ui-draggable'

// feed-list
export { FeedList, useRefreshAndBounce } from '@lynx-js/lynx-ui-feed-list'
export type {
  FeedListProps,
  FeedListRef,
  UseRefreshAndBounceReturn,
  useRefreshAndBounceReturn,
  RefreshProps,
} from '@lynx-js/lynx-ui-feed-list'

// form
export { FormRoot, FormSubmitButton, FormField } from '@lynx-js/lynx-ui-form'
export { FormContext } from '@lynx-js/lynx-ui-form'
export type {
  FormRootProps,
  FormSubmitButtonProps,
  FormFieldProps,
} from '@lynx-js/lynx-ui-form'

// input
export {
  Input,
  TextArea,
  KeyboardAwareRoot,
  KeyboardAwareTrigger,
  KeyboardAwareResponder,
  KeyboardAwareRootContext,
  KeyboardAwareTriggerContext,
} from '@lynx-js/lynx-ui-input'
export type {
  InputProps,
  InputRef,
  TextAreaProps,
  TextAreaRef,
  KeyboardAwareTriggerProps,
  KeyboardAwareResponderProps,
  KeyboardAwareRootProps,
} from '@lynx-js/lynx-ui-input'

// input-otp
export { InputOTP, InputOTPSlot } from '@lynx-js/lynx-ui-input-otp'
export type {
  InputOTPInputType,
  InputOTPLength,
  InputOTPProps,
  InputOTPRef,
  InputOTPRenderProps,
  InputOTPSlotProps,
  InputOTPSlotRenderProps,
  InputOTPSlotUIVariants,
  InputOTPUIVariants,
} from '@lynx-js/lynx-ui-input-otp'

// lazy-component
export { LazyComponent } from '@lynx-js/lynx-ui-lazy-component'
export type {
  LazyComponentRef,
  LazyComponentProps,
} from '@lynx-js/lynx-ui-lazy-component'

// list
export { List, ListEventMapping } from '@lynx-js/lynx-ui-list'
export type { ListRef, ListProps } from '@lynx-js/lynx-ui-list'

// popover
export {
  PopoverContext,
  useElementInfoReducer,
  PopoverArrow,
  PopoverAnchor,
  PopoverBackdrop,
  PopoverTrigger,
  PopoverContent,
  PopoverMotionContent,
  PopoverPositioner,
  PopoverRoot,
} from '@lynx-js/lynx-ui-popover'
export type {
  PopoverOverlayProps,
  PopoverArrowProps,
  PopoverAnchorProps,
  PopoverBackdropProps,
  PopoverContentProps,
  PopoverMotionContentProps,
  PopoverMotionOptions,
  PopoverMotionValues,
  PopoverMotionTarget,
  PopoverMotionTransition,
  PopoverPositionerProps,
  PopoverRootProps,
  PopoverTriggerProps,
} from '@lynx-js/lynx-ui-popover'

// radio-group
export {
  RadioIndicator,
  Radio,
  RadioGroupRoot,
} from '@lynx-js/lynx-ui-radio-group'
export type {
  RadioGroupRootProps,
  RadioIndicatorProps,
  RadioProps,
} from '@lynx-js/lynx-ui-radio-group'

// scroll-coordinator
export { ScrollCoordinator } from '@lynx-js/lynx-ui-scroll-coordinator'
export type {
  ScrollCoordinatorProps,
  ScrollCoordinatorRefreshOptions,
  ScrollCoordinatorRef,
  ScrollCoordinatorOffset,
  ScrollCoordinatorUIVariants,
} from '@lynx-js/lynx-ui-scroll-coordinator'

// scroll-view
export { ScrollView, useBounce } from '@lynx-js/lynx-ui-scroll-view'
export type {
  ScrollViewProps,
  ScrollViewRef,
  BounceHandlers,
  bounceHandlers,
  BounceableBasicProps,
} from '@lynx-js/lynx-ui-scroll-view'

// sortable
export {
  SortableRoot,
  SortableItem,
  SortableItemArea,
} from '@lynx-js/lynx-ui-sortable'
export type {
  SortableItemProps,
  SortableRootProps,
  SortableData,
} from '@lynx-js/lynx-ui-sortable'

// swipe-action
// Temporarily export types only; value export is omitted to align with current module declarations.
export { SwipeAction } from '@lynx-js/lynx-ui-swipe-action'
export type {
  SwipeActionProps,
  SwipeActionRef,
} from '@lynx-js/lynx-ui-swipe-action'

// swiper
export { Swiper, SwiperItem } from '@lynx-js/lynx-ui-swiper'
export type { SwiperItemProps } from '@lynx-js/lynx-ui-swiper'
export type { SwiperProps, SwiperRef } from '@lynx-js/lynx-ui-swiper'

// switch
export { Switch, SwitchThumb, SwitchTrack } from '@lynx-js/lynx-ui-switch'
export type {
  SwitchProps,
  SwitchThumbProps,
  SwitchTrackProps,
  SwitchRenderProps,
} from '@lynx-js/lynx-ui-switch'

// tab-group
export {
  TabsRoot,
  TabsBar,
  TabsItem,
  TabsPanel,
  TabsIndicator,
} from '@lynx-js/lynx-ui-tab-group'
export type {
  TabItemProps,
  TabsItemProps,
  TabsIndicatorAnimation,
  TabsIndicatorProps,
  TabsPanelProps,
  TabsPanelRef,
  TabsRootProps,
  TabsBarProps,
  TabsRootRef,
} from '@lynx-js/lynx-ui-tab-group'

// view-pager
export { ViewPager } from '@lynx-js/lynx-ui-view-pager'
export type {
  ViewPagerChangeEvent,
  ViewPagerExposureMargin,
  ViewPagerItemProps,
  ViewPagerLazyOptions,
  ViewPagerOffsetChangeEvent,
  ViewPagerProps,
  ViewPagerRef,
  ViewPagerWillChangeEvent,
} from '@lynx-js/lynx-ui-view-pager'

export {
  SheetRoot,
  SheetBody,
  SheetContent,
  SheetNestedScrollContent,
  SheetBackdrop,
  SheetHandle,
  SheetFooter,
  SheetView,
  SheetPositioner,
  useSnap,
  useSheetScrollGesture,
  useSheetSurface,
} from '@lynx-js/lynx-ui-sheet'
export type {
  SheetBackdropProps,
  SheetBodyProps,
  SheetContentProps,
  SheetCornerRadius,
  SheetFitBounds,
  SheetFitSnapPoint,
  SheetGestureConfig,
  SheetNestedScrollContentProps,
  SheetNestedScrollRenderProps,
  SheetGestureRelations,
  SheetScrollHandoff,
  SheetPresenceState,
  SheetRootProps,
  SheetRootRef,
  SheetSide,
  SheetSnapPoint,
  SheetSurfaceAlign,
  SheetSurfaceController,
  SheetSurfaceFrame,
  SheetSurfaceHandle,
  SheetSurfaceOptions,
  SheetSurfaceSize,
  SheetViewProps,
  SheetViewportInsets,
  SheetViewportSize,
  SheetPositionerProps,
  SheetHandleProps,
  SheetFooterProps,
  SheetTransition,
} from '@lynx-js/lynx-ui-sheet'

// slider
export {
  SliderRoot,
  SliderTrack,
  SliderIndicator,
  SliderThumb,
} from '@lynx-js/lynx-ui-slider'
export type {
  SliderIndicatorProps,
  SliderRangeValue,
  SliderRef,
  SliderRootProps,
  SliderThumbIndex,
  SliderThumbProps,
  SliderTrackProps,
  SliderUIVariants,
  SliderUpdateValueOptions,
  SliderValue,
  SliderValueChangeSource,
} from '@lynx-js/lynx-ui-slider'

// tooltip
export {
  TooltipArrow,
  TooltipContent,
  TooltipMotionContent,
  TooltipPositioner,
  TooltipRoot,
  TooltipTrigger,
} from '@lynx-js/lynx-ui-tooltip'
export type {
  TooltipArrowProps,
  TooltipContentProps,
  TooltipMotionContentProps,
  TooltipOverlayProps,
  TooltipPositionerProps,
  TooltipRootProps,
  TooltipTriggerProps,
  TooltipArrowUIVariants,
  TooltipContentUIVariants,
  TooltipMotionContentUIVariants,
  TooltipPositionerUIVariants,
  TooltipTriggerUIVariants,
} from '@lynx-js/lynx-ui-tooltip'

// toast
export {
  ToastContext,
  useToastSlideAnimation,
  calculateToastTargetPoint,
  performToastAnimation,
  ToastPositioner,
  ToastRoot,
  ToastContent,
  toast,
  ToastMountPoint,
  ToastDraggableContent,
} from '@lynx-js/lynx-ui-toast'
export type {
  StaticToastConfig,
  ToastContextType,
  ToastRootProps,
  ToastPositionerProps,
  ToastContentProps,
  ToastDraggableContentProps,
} from '@lynx-js/lynx-ui-toast'

// only presence types are exported
export type {
  PresenceAnimationStatus,
  PresenceState,
} from '@lynx-js/lynx-ui-presence'
