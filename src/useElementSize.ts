import { useLayoutEffect, useState, type RefObject } from 'react'

export interface Size {
  width: number
  height: number
}

/** Inner size of an element, without scrollbars. Null until it is first measured. */
export function useElementSize(ref: RefObject<HTMLElement | null>): Size | null {
  const [size, setSize] = useState<Size | null>(null)

  useLayoutEffect(() => {
    const element = ref.current
    if (!element) return
    const update = () => {
      // Rounded down, because clientHeight may round up, and content that is a fraction
      // of a pixel too large brings up a scrollbar.
      const bounds = element.getBoundingClientRect()
      const width = Math.floor(bounds.width) - (element.offsetWidth - element.clientWidth)
      const height = Math.floor(bounds.height) - (element.offsetHeight - element.clientHeight)
      setSize((old) => (old?.width === width && old.height === height ? old : { width, height }))
    }
    update()
    const observer = new ResizeObserver(update)
    observer.observe(element)
    return () => observer.disconnect()
  }, [ref])

  return size
}
