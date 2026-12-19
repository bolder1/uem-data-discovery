import { describe, expect, it } from 'vitest'
import { noticeLift, DEVICE_BULK_ACTIONS } from './devicesList'

describe('DEVICE_BULK_ACTIONS', () => {
  it('offers Sync, Lock, Restart and Add to group, in that order', () =>
    expect(DEVICE_BULK_ACTIONS.map((a) => a.label)).toEqual(['Sync', 'Lock', 'Restart', 'Add to group']))
  it('says what was sent, to how many devices, and when it runs', () => {
    const lock = DEVICE_BULK_ACTIONS.find((a) => a.label === 'Lock')!
    expect(lock.notice(3)).toBe("Lock sent to 3 devices. Runs on each device's next check-in.")
    expect(lock.notice(1)).toBe("Lock sent to 1 device. Runs on the device's next check-in.")
  })
  it('clears the selection after a command, but keeps it when nothing was sent', () => {
    expect(DEVICE_BULK_ACTIONS.filter((a) => a.clears).map((a) => a.label)).toEqual(['Sync', 'Lock', 'Restart'])
    expect(DEVICE_BULK_ACTIONS.find((a) => a.label === 'Add to group')!.notice(2)).toBe('Add to group is not in this prototype yet.')
  })
})

describe('noticeLift', () => {
  it('lifts the notice above the bulk bar while devices are ticked under IDP', () =>
    expect(noticeLift(true, 3)).toBe('bottom-24'))
  it('leaves the notice where it is otherwise', () => {
    expect(noticeLift(true, 0)).toBe('')
    expect(noticeLift(false, 3)).toBe('')
  })
})
