import { useCallback, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react'

// Shrinks its content (never enlarges) so the natural height fits the box: no clipping on any screen.
export function FitBox({ children }: { children: ReactNode }) {
  const outer = useRef<HTMLDivElement>(null)
  const inner = useRef<HTMLDivElement>(null)
  const [k, setK] = useState(1)
  // Width stays fixed, so scrollHeight (unaffected by the transform) is stable and cannot oscillate.
  const measure = useCallback(() => {
    if (!outer.current || !inner.current) return
    const next = Math.min(1, outer.current.clientHeight / Math.max(1, inner.current.scrollHeight))
    setK(prev => (Math.abs(next - prev) > 0.01 ? next : prev))
  }, [])
  useLayoutEffect(measure, [children, measure])
  useEffect(() => {
    const ro = new ResizeObserver(measure)
    ro.observe(outer.current!); ro.observe(inner.current!)
    return () => ro.disconnect()
  }, [measure])
  return (
    <div ref={outer} className="h-full overflow-hidden">
      <div ref={inner} style={{ transform: `scale(${k})`, transformOrigin: 'top center' }}>{children}</div>
    </div>
  )
}
