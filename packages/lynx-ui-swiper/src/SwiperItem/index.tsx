// Copyright 2026 The Lynx Authors. All rights reserved.
// Licensed under the Apache License Version 2.0 that can be found in the
// LICENSE file in the root directory of this source tree.

import {
  memo,
  runOnMainThread,
  useContext,
  useEffect,
  useMainThreadRef,
  useMemo,
  useRef,
} from '@lynx-js/react'
import type { ReactElement, RefObject } from '@lynx-js/react'

import type { CSSProperties, MainThread } from '@lynx-js/types'

import { SwiperContext, SwiperItemContext } from '../store'
import type { CompoundModeConfig, SwiperContextProps } from '../types'

export interface SwiperItemProps {
  /**
   * Index of current SwiperItem, out of Swiper's data.
   * @Android
   * @iOS
   * @Harmony
   */
  index?: number
  /**
   * Children of SwiperItem
   * @Android
   * @iOS
   * @Harmony
   */
  children: ReactElement | ReactElement[]
  /**
   * Style of SwiperItem
   * @Android
   * @iOS
   * @Harmony
   */
  style?: CSSProperties
  /**
   * Physical index of current SwiperItem.
   * Kept for compatibility with existing manual usage. This is resolved
   * automatically when SwiperItem is rendered inside Swiper's children function.
   * @Android
   * @iOS
   * @Harmony
   */
  realIndex?: number
  /**
   * `overlap` attribute applied to the view rendered by SwiperItem.
   * This property is used only when opacity has issues.
   * Refer to {@link https://lynxjs.org/api/css/properties/opacity#opacity}
   * @Android
   * @iOS
   * @Harmony
   * @zh 应用到SwiperItem自身渲染的view上的overlap属性，用于处理透明度渲染问题。
   */
  overlap?: boolean
}

interface IFirstScreenStyle extends
  Pick<
    SwiperContextProps,
    | 'itemWidth'
    | 'itemHeight'
    | 'initialIndex'
    | 'customAnimationFirstScreen'
    | 'RTL'
  >
{
  itemRef: RefObject<MainThread.Element | undefined>
  spaceBetween: number
  realIndex: number
  modeConfig: CompoundModeConfig
}

function useFirstScreenStyle(props: IFirstScreenStyle) {
  const {
    itemWidth,
    spaceBetween,
    itemHeight,
    itemRef,
    customAnimationFirstScreen,
    realIndex,
    modeConfig,
    initialIndex,
    RTL,
  } = props

  const spacingOnLeft = RTL === true
  const marginKey = spacingOnLeft ? 'margin-left' : 'margin-right'

  const containerStyle = useMemo(() => {
    if (modeConfig.mode === 'normal') {
      let style: CSSProperties = {
        width: `${itemWidth}px`,
        height: `${itemHeight}px`,
        [spacingOnLeft ? 'marginLeft' : 'marginRight']: `${spaceBetween}px`,
      }
      if (customAnimationFirstScreen) {
        const customStyle = customAnimationFirstScreen(
          -initialIndex + realIndex,
          realIndex,
        )
        style = {
          ...style,
          ...customStyle,
        }
      }

      return style
    } else if (modeConfig.mode === 'custom') {
      let style: CSSProperties = {
        width: `${itemWidth}px`,
        height: `${itemHeight}px`,
        position: 'absolute',
      }
      if (customAnimationFirstScreen) {
        const customStyle = customAnimationFirstScreen(
          -initialIndex + realIndex,
          realIndex,
        )
        style = {
          ...style,
          ...customStyle,
        }
      }

      return style
    }
  }, [])

  function updateItemStyle(style: Record<string, string>) {
    'main thread'
    itemRef.current?.setStyleProperties(style)
  }

  const prevStyleRef = useRef({
    itemWidth,
    itemHeight,
    spaceBetween,
    marginKey,
    mode: modeConfig.mode,
  })

  useEffect(() => {
    const prev = prevStyleRef.current
    const style: Record<string, string> = {}

    if (prev.itemWidth !== itemWidth) {
      style.width = `${itemWidth}px`
    }
    if (prev.itemHeight !== itemHeight) {
      style.height = `${itemHeight}px`
    }
    if (modeConfig.mode === 'normal') {
      if (
        prev.mode !== 'normal'
        || prev.marginKey !== marginKey
        || prev.spaceBetween !== spaceBetween
      ) {
        if (prev.mode === 'normal' && prev.marginKey !== marginKey) {
          style[prev.marginKey] = '0px'
        }
        style[marginKey] = `${spaceBetween}px`
      }
    } else if (prev.mode === 'normal') {
      style[prev.marginKey] = '0px'
    }

    prevStyleRef.current = {
      itemWidth,
      itemHeight,
      spaceBetween,
      marginKey,
      mode: modeConfig.mode,
    }

    if (Object.keys(style).length > 0) {
      void runOnMainThread(updateItemStyle)(style)
    }
  }, [itemWidth, itemHeight, spaceBetween, marginKey, modeConfig.mode])

  return {
    containerStyle,
  }
}

const SwiperItem = (
  { index, realIndex, children, overlap }: SwiperItemProps,
) => {
  const {
    itemWidth,
    itemHeight,
    setChildrenRef,
    modeConfig,
    customAnimationFirstScreen,
    initialIndex = 0,
    spaceBetween,
    RTL,
  } = useContext(SwiperContext)
  const itemContext = useContext(SwiperItemContext)
  const resolvedIndex = index ?? itemContext?.index
  const resolvedRealIndex = realIndex ?? itemContext?.realIndex ?? resolvedIndex
  const hasResolvedIndex = resolvedIndex !== undefined
  const effectiveRealIndex = resolvedRealIndex ?? 0
  const swiperItemRef = useMainThreadRef<MainThread.Element>()

  const { containerStyle } = useFirstScreenStyle({
    itemWidth,
    itemHeight,
    spaceBetween,
    itemRef: swiperItemRef,
    modeConfig,
    realIndex: effectiveRealIndex,
    initialIndex,
    customAnimationFirstScreen,
    RTL,
  })

  if (!hasResolvedIndex) {
    throw new Error(
      'SwiperItem must be rendered inside Swiper children or receive an index prop.',
    )
  }

  function setRef(ref: MainThread.Element) {
    'main thread'
    swiperItemRef.current = ref
    setChildrenRef(ref, effectiveRealIndex)
  }

  return (
    <view
      class='lynx-ui-swiper__item'
      style={containerStyle}
      main-thread:ref={setRef}
      overlap={overlap}
    >
      {children}
    </view>
  )
}

const MemoSwiperItem = memo(SwiperItem) as typeof SwiperItem

export { MemoSwiperItem as SwiperItem }
