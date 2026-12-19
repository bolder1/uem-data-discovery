// IDP full pager: rows per page, the range, numbered pages. Sits under the table.
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { PAGE_SIZES, pageNumbers, paginate } from '@/lib/paging'
import { cn } from '@/lib/utils'

export function Pager({ page, pages, size, total, onPage, onSize, className }: {
  page: number
  pages: number
  size: number
  total: number
  onPage: (page: number) => void
  onSize: (size: number) => void
  className?: string
}) {
  const { start, end } = paginate(total, page, size)
  return (
    <nav aria-label="Pages" data-slot="pager"
      className={cn('flex flex-wrap items-center justify-between gap-3 text-sm text-muted-foreground', className)}>
      <div className="flex items-center gap-2">
        <span>Rows per page</span>
        <Select value={String(size)} onValueChange={(v) => onSize(Number(v))}>
          <SelectTrigger size="sm" className="w-18" aria-label="Rows per page"><SelectValue /></SelectTrigger>
          <SelectContent>{PAGE_SIZES.map((n) => <SelectItem key={n} value={String(n)}>{n}</SelectItem>)}</SelectContent>
        </Select>
      </div>
      <div className="flex items-center gap-3">
        <span className="tabular-nums">{`${start}–${end} of ${total}`}</span>
        <div className="flex items-center gap-1">
          <Button variant="ghost" size="icon-sm" aria-label="Previous page" disabled={page <= 1} onClick={() => onPage(page - 1)}>
            <ChevronLeft />
          </Button>
          {pageNumbers(page, pages).map((n, i) =>
            n === '…' ? (
              <span key={`gap-${i}`} className="w-6 text-center" aria-hidden>…</span>
            ) : (
              <Button key={n} variant="ghost" size="icon-sm" aria-current={n === page ? 'page' : undefined} onClick={() => onPage(n)}
                className={cn('tabular-nums', n === page && 'bg-accent font-semibold text-accent-foreground')}>{n}</Button>
            ),
          )}
          <Button variant="ghost" size="icon-sm" aria-label="Next page" disabled={page >= pages} onClick={() => onPage(page + 1)}>
            <ChevronRight />
          </Button>
        </div>
      </div>
    </nav>
  )
}

/** A table stacked over its pager when `on` (IDP); otherwise the table alone, with no wrapper, so Current markup is unchanged. */
export function PagerStack({ on, children }: { on: boolean; children: React.ReactNode }) {
  return on ? <div className="space-y-3">{children}</div> : <>{children}</>
}
