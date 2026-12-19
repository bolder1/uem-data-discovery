import { useLayoutEffect, useRef, useState, type ReactNode } from 'react'

/**
 * Renders children at a fixed design size and scales them down to fit.
 * Default: fit the container's width (height follows).
 * `fit`: fit inside both width and height of the container, centred, so the whole device shows at a glance.
 */
export function ScaledFrame({ width, height, fit, children }: { width: number; height: number; fit?: boolean; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null)
  const [scale, setScale] = useState(1)

  useLayoutEffect(() => {
    const el = ref.current
    if (!el) return
    const ro = new ResizeObserver(([e]) => {
      const { width: cw, height: ch } = e.contentRect
      setScale(fit ? Math.max(0.2, Math.min(1, cw / width, ch / height)) : Math.min(1, cw / width))
    })
    ro.observe(el)
    return () => ro.disconnect()
  }, [width, height, fit])

  if (fit)
    return (
      <div ref={ref} className="flex h-full w-full min-h-0 min-w-0 items-center justify-center overflow-hidden">
        <div style={{ width: width * scale, height: height * scale }} className="shrink-0">
          <div style={{ width, height, transform: `scale(${scale})`, transformOrigin: 'top left' }}>{children}</div>
        </div>
      </div>
    )

  return (
    <div ref={ref} className="w-full min-w-0 overflow-hidden" style={{ height: height * scale }}>
      <div style={{ width, height, transform: `scale(${scale})`, transformOrigin: 'top left' }}>{children}</div>
    </div>
  )
}
