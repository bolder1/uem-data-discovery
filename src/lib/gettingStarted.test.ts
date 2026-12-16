import { describe, expect, it } from 'vitest'
import { firstDeviceReady, parseState, progress, statusOf, stepsFor, type GSState, type StepId } from './gettingStarted'

describe('stepsFor', () => {
  it('returns nothing for no platforms', () => expect(stepsFor([])).toEqual([]))
  it('shows Apple steps once for macOS + iPhone', () =>
    expect(stepsFor(['macos', 'ios']).filter((s) => s.group === 'apple').map((s) => s.id)).toEqual(['apns', 'abm']))
  it('orders groups by platform then next', () =>
    expect([...new Set(stepsFor(['android', 'windows']).map((s) => s.group))]).toEqual(['windows', 'android', 'next']))
})

describe('statusOf / firstDeviceReady', () => {
  const st = (done: StepId[]): GSState => ({ platforms: ['windows', 'macos'], done })
  const step = (id: StepId) => stepsFor(['windows', 'macos']).find((s) => s.id === id)!
  it('marks a required unfinished step as attention', () => expect(statusOf(step('apns'), st([]))).toBe('attention'))
  it('marks an optional unfinished step as todo', () => expect(statusOf(step('abm'), st([]))).toBe('todo'))
  it('marks a finished step as done', () => expect(statusOf(step('apns'), st(['apns']))).toBe('done'))
  it('locks enroll until one platform is ready', () => {
    expect(statusOf(step('enroll'), st(['apns']))).toBe('todo')
    expect(statusOf(step('enroll'), st([]))).toBe('locked')
  })
  it('optional steps do not block readiness', () => expect(firstDeviceReady(st(['winEnroll']))).toBe(true))
  it('is not ready with nothing chosen', () => expect(firstDeviceReady({ platforms: [], done: [] })).toBe(false))
})

describe('progress', () => {
  it('ignores done steps of platforms no longer chosen', () =>
    expect(progress(stepsFor(['windows']), { platforms: ['windows'], done: ['apns', 'winEnroll'] }).done).toBe(1))
})

describe('parseState', () => {
  it('survives garbage', () => expect(parseState('{nope')).toEqual({ platforms: [], done: [] }))
  it('drops unknown values', () =>
    expect(parseState(JSON.stringify({ platforms: ['windows', 'beos'], done: ['apns', 'x'] }))).toEqual({ platforms: ['windows'], done: ['apns'] }))
  it('handles null', () => expect(parseState(null)).toEqual({ platforms: [], done: [] }))
  it('handles the wrong shape', () => expect(parseState('[1,2]')).toEqual({ platforms: [], done: [] }))
})
