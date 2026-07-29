import { useRef, useState } from 'react'

export interface PaneResizeHandleProps {
  label: string
  /** Which edge of the parent pane the handle sits on. */
  edge: 'start' | 'end'
  /**
   * `horizontal` resizes width (default). `vertical` resizes height — used by
   * bottom drawers such as the terminal.
   */
  direction?: 'horizontal' | 'vertical'
  minWidth: number
  maxWidth: (containerSize: number) => number
  onResize: (size: number) => void
  onReset: () => void
}

interface DragState {
  pointerId: number
  startPointer: number
  startSize: number
  containerSize: number
}

/**
 * Drag handle that resizes its parent pane within the parent's container.
 * Sizes are measured at drag start, so the pane may be sized by any CSS default.
 */
export function PaneResizeHandle({
  label,
  edge,
  direction = 'horizontal',
  minWidth,
  maxWidth,
  onResize,
  onReset,
}: PaneResizeHandleProps): React.JSX.Element {
  const drag = useRef<DragState | undefined>(undefined)
  const [dragging, setDragging] = useState(false)
  const vertical = direction === 'vertical'

  const onPointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    if (event.button !== 0) return
    const pane = event.currentTarget.parentElement
    const container = pane?.parentElement
    if (!pane || !container) return
    event.preventDefault()
    event.currentTarget.setPointerCapture(event.pointerId)
    const paneRect = pane.getBoundingClientRect()
    const containerRect = container.getBoundingClientRect()
    drag.current = {
      pointerId: event.pointerId,
      startPointer: vertical ? event.clientY : event.clientX,
      startSize: vertical ? paneRect.height : paneRect.width,
      containerSize: vertical ? containerRect.height : containerRect.width,
    }
    setDragging(true)
  }

  const onPointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    const state = drag.current
    if (!state || state.pointerId !== event.pointerId) return
    const pointer = vertical ? event.clientY : event.clientX
    const delta = pointer - state.startPointer
    const raw = state.startSize + (edge === 'end' ? delta : -delta)
    const limit = Math.max(minWidth, maxWidth(state.containerSize))
    onResize(Math.round(Math.min(limit, Math.max(minWidth, raw))))
  }

  const endDrag = (event: React.PointerEvent<HTMLDivElement>) => {
    if (drag.current?.pointerId !== event.pointerId) return
    drag.current = undefined
    setDragging(false)
  }

  return (
    <div
      className={`pane-resize-handle is-${edge} is-${direction} ${dragging ? 'is-dragging' : ''}`}
      role="separator"
      aria-orientation={vertical ? 'horizontal' : 'vertical'}
      aria-label={label}
      title="Drag to resize · double-click to reset"
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={endDrag}
      onPointerCancel={endDrag}
      onDoubleClick={onReset}
    />
  )
}
