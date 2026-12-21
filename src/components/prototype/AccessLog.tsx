// Who tried to sign in to the prototype, from this browser (the Designer's account menu opens it).
import { ScrollText } from 'lucide-react'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { EmptyState } from '@/components/common/EmptyState'
import { formatDateTime } from '@/lib/format'
import { readLog, type Attempt } from '@/lib/roles'

export function AccessLogTable({ log }: { log: Attempt[] }) {
  if (!log.length) return <EmptyState compact icon={ScrollText} title="No sign-in attempts yet." />
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>When</TableHead>
          <TableHead>Email</TableHead>
          <TableHead>Result</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {log.map((a, i) => (
          <TableRow key={`${a.at}-${i}`}>
            <TableCell className="tabular-nums">{formatDateTime(new Date(a.at).toISOString())}</TableCell>
            <TableCell>{a.email}</TableCell>
            <TableCell className={a.passed ? undefined : 'text-destructive'}>{a.passed ? 'Passed' : 'Refused'}</TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  )
}

export function AccessLogDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-xl">
        <DialogHeader><DialogTitle>Access log</DialogTitle></DialogHeader>
        <div className="max-h-[60svh] overflow-y-auto">{open && <AccessLogTable log={readLog()} />}</div>
      </DialogContent>
    </Dialog>
  )
}
