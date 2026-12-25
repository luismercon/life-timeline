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
    const update = (width: number, height: number) =>
      setSize((old) => (old?.width === width && old.height === height ? old : { width, height }))

    update(element.clientWidth, element.clientHeight)
    // clientHeight is rounded, and may be more than there is. Content of that size brings up
    // scrollbars, which make the content smaller, which hides them again, without end. The
    // observer knows the exact size before anything is painted, so that one is rounded down.
    const observer = new ResizeObserver(([{ contentRect }]) =>
      update(Math.floor(contentRect.width), Math.floor(contentRect.height)),
    )
    observer.observe(element)
    return () => observer.disconnect()
  }, [ref])

  return size
}
