import type { Blocker } from '@/lib/router'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'

// Prompts before navigation discards an in-progress wizard draft.
export function DiscardDraftDialog({
  blocker,
  what = 'draft',
  title,
  onProceed,
}: {
  blocker: Blocker
  what?: string
  title?: string
  /** Runs on Discard, before leaving, while this page is still mounted. */
  onProceed?: () => void
}) {
  const blocked = blocker.state === 'blocked'
  return (
    <AlertDialog
      open={blocked}
      onOpenChange={(open) => {
        if (!open && blocker.state === 'blocked') blocker.reset()
      }}
    >
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{title ?? `Discard this ${what}?`}</AlertDialogTitle>
          <AlertDialogDescription>
            Your progress here will be lost.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel
            onClick={() => {
              if (blocker.state === 'blocked') blocker.reset()
            }}
          >
            Keep editing
          </AlertDialogCancel>
          <AlertDialogAction
            onClick={(e) => {
              // Keep Radix from closing the dialog itself: its close would call
              // reset() right after proceed(), and on browser Back (an async
              // history.go) that reset wins and the blocker fires again. The
              // dialog closes anyway once the blocker leaves 'blocked'.
              e.preventDefault()
              if (blocker.state !== 'blocked') return
              onProceed?.()
              blocker.proceed()
            }}
          >
            Discard
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}

// Same prompt for a side panel that is closing with unsaved edits.
export function DiscardChangesDialog({
  open,
  onKeep,
  onDiscard,
}: {
  open: boolean
  onKeep: () => void
  onDiscard: () => void
}) {
  return (
    <AlertDialog open={open} onOpenChange={(o) => !o && onKeep()}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Discard unsaved changes?</AlertDialogTitle>
          <AlertDialogDescription>
            Your edits in this panel will be lost.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Keep editing</AlertDialogCancel>
          <AlertDialogAction onClick={onDiscard}>Discard</AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
