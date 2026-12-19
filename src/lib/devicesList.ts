// All devices: what the bulk bar can do to the ticked devices.

export interface DeviceBulkAction {
  label: string
  /** The status line shown after the click. */
  notice: (count: number) => string
  /** Clear the selection afterwards: true once a command went out. */
  clears: boolean
}

const sent = (label: string) => (n: number) =>
  n === 1 ? `${label} sent to 1 device. Runs on the device's next check-in.` : `${label} sent to ${n} devices. Runs on each device's next check-in.`

export const DEVICE_BULK_ACTIONS: DeviceBulkAction[] = [
  { label: 'Sync', notice: sent('Sync'), clears: true },
  { label: 'Lock', notice: sent('Lock'), clears: true },
  { label: 'Restart', notice: sent('Restart'), clears: true },
  { label: 'Add to group', notice: () => 'Add to group is not in this prototype yet.', clears: false },
]

/** Under IDP the bulk bar sits at the bottom centre while devices are ticked; lift the notice above it so it never covers the bar's buttons. */
export const noticeLift = (idp: boolean, ticked: number) => (idp && ticked > 0 ? 'bottom-24' : '')
