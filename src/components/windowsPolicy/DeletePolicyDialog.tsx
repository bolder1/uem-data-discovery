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
import type { WindowsPolicy } from '@/data/windowsPolicySchema'

export function DeletePolicyDialog({
  policy,
  onCancel,
  onConfirm,
}: {
  policy: WindowsPolicy | null
  onCancel: () => void
  onConfirm: () => void
}) {
  return (
    <AlertDialog open={!!policy} onOpenChange={(open) => !open && onCancel()}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Delete {policy?.name}?</AlertDialogTitle>
          <AlertDialogDescription>
            Devices keep their current settings until another policy changes them.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Cancel</AlertDialogCancel>
          <AlertDialogAction variant="destructive" onClick={onConfirm}>
            Delete policy
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
