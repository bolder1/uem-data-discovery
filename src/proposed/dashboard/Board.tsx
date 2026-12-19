// The grid of rows and columns. In Customize mode widgets can be dragged (pointer) or moved from
// their menu (keyboard), columns resized from their edge, and widgets removed.
import { useRef, useState, type PointerEvent as ReactPointerEvent } from 'react'
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, Download, GripVertical, Maximize2, MoreHorizontal, Trash2 } from 'lucide-react'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { cn } from '@/lib/utils'
import { widgetDef } from './catalog'
import { dropWidget, moveWidget, removeWidget, resizeColumn, type DropTarget } from './layout'
import type { Column, Dashboard, WidgetInstance } from './model'
import { MAX_STACK } from './model'
import { WIDGETS } from './widgets'
import type { WidgetData } from './widgetData'

const SPAN_CLASS: Record<number, string> = {
  1: '@4xl:col-span-1', 2: '@4xl:col-span-2', 3: '@4xl:col-span-3', 4: '@4xl:col-span-4', 5: '@4xl:col-span-5', 6: '@4xl:col-span-6',
  7: '@4xl:col-span-7', 8: '@xl:col-span-2 @4xl:col-span-8', 9: '@xl:col-span-2 @4xl:col-span-9', 10: '@xl:col-span-2 @4xl:col-span-10', 11: '@xl:col-span-2 @4xl:col-span-11', 12: '@xl:col-span-2 @4xl:col-span-12',
}

type Drag = { widgetId: string; x: number; y: number; target: DropTarget | null }

/** Reads the drop target under the pointer from data attributes on the slots drawn while dragging. */
function targetAt(x: number, y: number): DropTarget | null {
  for (const el of document.elementsFromPoint(x, y)) {
    const h = el as HTMLElement
    if (h.dataset.dropNewRow !== undefined) return { newRowAt: Number(h.dataset.dropNewRow) }
    if (h.dataset.dropRow) return { rowId: h.dataset.dropRow, index: Number(h.dataset.dropIndex) }
    if (h.dataset.dropColumn) return { columnId: h.dataset.dropColumn }
  }
  return null
}

const sameTarget = (a: DropTarget | null, b: DropTarget | null) => JSON.stringify(a) === JSON.stringify(b)

export function Board({
  dashboard,
  data,
  editing,
  onChange,
  onExpand,
  onCsv,
}: {
  dashboard: Dashboard
  data: WidgetData
  editing: boolean
  onChange: (fn: (d: Dashboard) => Dashboard) => void
  onExpand: (w: WidgetInstance) => void
  onCsv: (w: WidgetInstance) => void
}) {
  const [drag, setDrag] = useState<Drag | null>(null)

  const startDrag = (e: ReactPointerEvent, widgetId: string) => {
    if (e.button !== 0) return
    e.preventDefault()
    const el = e.currentTarget as HTMLElement
    el.setPointerCapture(e.pointerId)
    setDrag({ widgetId, x: e.clientX, y: e.clientY, target: null })
  }
  const moveDrag = (e: ReactPointerEvent) => {
    if (!drag) return
    const target = targetAt(e.clientX, e.clientY)
    setDrag((d) => (d ? { ...d, x: e.clientX, y: e.clientY, target: sameTarget(d.target, target) ? d.target : target } : d))
  }
  const endDrag = () => {
    if (drag?.target) {
      const { widgetId, target } = drag
      onChange((d) => dropWidget(d, widgetId, target))
    }
    setDrag(null)
  }

  if (dashboard.rows.length === 0) {
    return (
      <div className="rounded-xl border border-dashed bg-card/50 px-6 py-16 text-center text-sm text-muted-foreground">
        This dashboard is empty. {editing ? 'Add a widget to start.' : 'Choose Customize, then Add widget.'}
      </div>
    )
  }

  const dragging = drag !== null
  const newRowSlot = (at: number) =>
    dragging ? (
      <div
        key={`new-${at}`}
        data-drop-new-row={at}
        className={cn('h-4 rounded-md border-2 border-dashed transition-colors', sameTarget(drag.target, { newRowAt: at }) ? 'border-brand bg-brand/10' : 'border-transparent')}
      />
    ) : null

  return (
    <div className={cn('@container space-y-4', dragging && 'cursor-grabbing select-none')} onPointerMove={moveDrag} onPointerUp={endDrag} onPointerCancel={() => setDrag(null)}>
      {newRowSlot(0)}
      {dashboard.rows.map((row, ri) => (
        <div key={row.id} className="space-y-4">
          <div className="relative grid grid-cols-1 gap-4 @xl:grid-cols-2 @4xl:grid-cols-12">
            {row.columns.map((col, ci) => (
              <ColumnView
                key={col.id}
                col={col}
                rowId={row.id}
                index={ci}
                last={ci === row.columns.length - 1}
                data={data}
                editing={editing}
                drag={drag}
                onStartDrag={startDrag}
                onChange={onChange}
                onExpand={onExpand}
                onCsv={onCsv}
              />
            ))}
          </div>
          {newRowSlot(ri + 1)}
        </div>
      ))}
    </div>
  )
}

function ColumnView({
  col,
  rowId,
  index,
  last,
  data,
  editing,
  drag,
  onStartDrag,
  onChange,
  onExpand,
  onCsv,
}: {
  col: Column
  rowId: string
  index: number
  last: boolean
  data: WidgetData
  editing: boolean
  drag: Drag | null
  onStartDrag: (e: ReactPointerEvent, widgetId: string) => void
  onChange: (fn: (d: Dashboard) => Dashboard) => void
  onExpand: (w: WidgetInstance) => void
  onCsv: (w: WidgetInstance) => void
}) {
  const ref = useRef<HTMLDivElement>(null)
  const resizing = useRef<{ x: number; span: number; colWidth: number } | null>(null)
  const dragging = drag !== null
  const canStack = dragging && col.widgets.length < MAX_STACK && !col.widgets.some((w) => w.id === drag.widgetId)
  const stackOn = dragging && sameTarget(drag.target, { columnId: col.id })

  const slot = (at: number) =>
    dragging ? (
      <div
        data-drop-row={rowId}
        data-drop-index={at}
        className={cn(
          'absolute top-0 bottom-0 z-10 w-3 rounded-full transition-colors',
          at === index ? '-left-3.5' : '-right-3.5',
          sameTarget(drag.target, { rowId, index: at }) ? 'bg-brand' : 'bg-transparent',
        )}
      />
    ) : null

  return (
    <div ref={ref} className={cn('relative flex min-w-0 flex-col gap-4', SPAN_CLASS[col.span])} data-drop-column={canStack ? col.id : undefined}>
      {slot(index)}
      {last && slot(index + 1)}
      {col.widgets.map((w) => (
        <WidgetFrame
          key={w.id}
          widget={w}
          data={data}
          editing={editing}
          lifted={drag?.widgetId === w.id}
          onStartDrag={onStartDrag}
          onMove={(dir) => onChange((d) => moveWidget(d, w.id, dir))}
          onRemove={() => onChange((d) => removeWidget(d, w.id))}
          onResize={(span) => onChange((d) => resizeColumn(d, col.id, span))}
          span={col.span}
          onExpand={() => onExpand(w)}
          onCsv={() => onCsv(w)}
        />
      ))}
      {canStack && (
        <div className={cn('flex h-16 items-center justify-center rounded-xl border-2 border-dashed text-xs transition-colors', stackOn ? 'border-brand bg-brand/10 text-brand' : 'text-muted-foreground')}>
          Drop to stack here
        </div>
      )}
      {editing && !dragging && (
        <div
          role="separator"
          aria-label="Resize column"
          title="Drag to resize"
          onPointerDown={(e) => {
            e.preventDefault()
            e.currentTarget.setPointerCapture(e.pointerId)
            const grid = ref.current?.parentElement
            resizing.current = { x: e.clientX, span: col.span, colWidth: grid ? grid.clientWidth / 12 : 80 }
          }}
          onPointerMove={(e) => {
            const r = resizing.current
            if (!r) return
            const next = r.span + Math.round((e.clientX - r.x) / r.colWidth)
            if (next !== col.span) onChange((d) => resizeColumn(d, col.id, next))
          }}
          onPointerUp={() => (resizing.current = null)}
          className="absolute -right-2.5 top-1/2 z-10 hidden h-10 w-1.5 -translate-y-1/2 cursor-col-resize rounded-full bg-border transition-colors hover:bg-brand @4xl:block"
        />
      )}
    </div>
  )
}

function WidgetFrame({
  widget,
  data,
  editing,
  lifted,
  span,
  onStartDrag,
  onMove,
  onRemove,
  onResize,
  onExpand,
  onCsv,
}: {
  widget: WidgetInstance
  data: WidgetData
  editing: boolean
  lifted: boolean
  span: number
  onStartDrag: (e: ReactPointerEvent, widgetId: string) => void
  onMove: (dir: 'left' | 'right' | 'up' | 'down') => void
  onRemove: () => void
  onResize: (span: number) => void
  onExpand: () => void
  onCsv: () => void
}) {
  const def = widgetDef(widget.type)
  const sizes = [3, 4, 6, 8, 12].filter((s) => s >= def.minSpan && s <= def.maxSpan)
  return (
    <section
      aria-label={def.title}
      className={cn(
        'flex min-h-40 flex-col rounded-xl border bg-card shadow-sm transition-[opacity,box-shadow]',
        editing && 'ring-1 ring-transparent hover:ring-brand/30',
        lifted && 'opacity-40',
      )}
    >
      <header className="flex items-center gap-1.5 px-4 pt-3.5 pb-2">
        {editing && (
          <button
            type="button"
            aria-label={`Drag ${def.title}`}
            onPointerDown={(e) => onStartDrag(e, widget.id)}
            className="-ml-1.5 flex size-6 cursor-grab touch-none items-center justify-center rounded text-muted-foreground hover:bg-secondary active:cursor-grabbing"
          >
            <GripVertical className="size-4" />
          </button>
        )}
        <h3 className="flex-1 truncate text-sm font-semibold text-foreground">{def.title}</h3>
        <DropdownMenu>
          <DropdownMenuTrigger aria-label={`${def.title} options`} className="flex size-7 items-center justify-center rounded-md text-muted-foreground outline-none hover:bg-secondary focus-visible:ring-2 focus-visible:ring-ring/40">
            <MoreHorizontal className="size-4" />
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-48">
            <DropdownMenuItem onSelect={onExpand}>
              <Maximize2 className="size-4" /> Expand
            </DropdownMenuItem>
            <DropdownMenuItem onSelect={onCsv}>
              <Download className="size-4" /> Download CSV
            </DropdownMenuItem>
            {editing && (
              <>
                <DropdownMenuSeparator />
                <DropdownMenuLabel className="text-xs font-normal text-muted-foreground">Move</DropdownMenuLabel>
                <DropdownMenuItem onSelect={() => onMove('left')}>
                  <ArrowLeft className="size-4" /> Left
                </DropdownMenuItem>
                <DropdownMenuItem onSelect={() => onMove('right')}>
                  <ArrowRight className="size-4" /> Right
                </DropdownMenuItem>
                <DropdownMenuItem onSelect={() => onMove('up')}>
                  <ArrowUp className="size-4" /> Up a row
                </DropdownMenuItem>
                <DropdownMenuItem onSelect={() => onMove('down')}>
                  <ArrowDown className="size-4" /> Down a row
                </DropdownMenuItem>
                <DropdownMenuSub>
                  <DropdownMenuSubTrigger>Width</DropdownMenuSubTrigger>
                  <DropdownMenuSubContent>
                    {sizes.map((s) => (
                      <DropdownMenuItem key={s} onSelect={() => onResize(s)} className={cn(s === span && 'text-brand')}>
                        {s === 12 ? 'Full row' : `${s} of 12`}
                      </DropdownMenuItem>
                    ))}
                  </DropdownMenuSubContent>
                </DropdownMenuSub>
                <DropdownMenuSeparator />
                <DropdownMenuItem onSelect={onRemove}>
                  <Trash2 className="size-4" /> Remove
                </DropdownMenuItem>
              </>
            )}
          </DropdownMenuContent>
        </DropdownMenu>
      </header>
      <div className="@container min-w-0 flex-1 px-4 pb-4">{WIDGETS[widget.type].render(data)}</div>
    </section>
  )
}
