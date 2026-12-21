import { describe, expect, it } from 'vitest'
import * as O from './onboarding'

const AT = '2026-12-18T10:00:00Z'

describe('onboarding', () => {
  it('walks agent → token → approve → done', () => {
    let s = O.INITIAL
    expect(O.stage(s)).toBe('agent')
    s = O.download(s)
    expect(O.stage(s)).toBe('token')
    s = O.simulateRequest(s, AT)
    expect(O.stage(s)).toBe('approve')
    s = O.decide(s, s.requests[0].id, 'approved', AT)
    expect(O.stage(s)).toBe('done')
    expect(O.approvedDevices(s)).toHaveLength(1)
  })

  it('a rejected PC never becomes a device', () => {
    let s = O.simulateRequest(O.download(O.INITIAL), AT)
    s = O.decide(s, s.requests[0].id, 'rejected', AT)
    expect(O.hasFirstDevice(s)).toBe(false)
    expect(O.stage(s)).toBe('token')
  })

  it('decides a request only once', () => {
    let s = O.simulateRequest(O.INITIAL, AT)
    s = O.decide(s, 'req-1', 'rejected', AT)
    s = O.decide(s, 'req-1', 'approved', AT)
    expect(s.requests[0].status).toBe('rejected')
  })

  it('gives each simulated PC its own name', () => {
    let s = O.INITIAL
    for (let i = 0; i < 4; i++) s = O.simulateRequest(s, AT)
    expect(new Set(s.requests.map((r) => r.device)).size).toBe(4)
  })

  it('suggests templates from priorities, with a data default', () => {
    expect(O.suggestedTemplates({ ...O.EMPTY_ANSWERS, priorities: ['email', 'usb'] })).toEqual(['t-mail-pii', 't-finance-usb'])
    expect(O.suggestedTemplates({ ...O.EMPTY_ANSWERS, protect: ['mdm'], priorities: ['passcode'] })).toEqual([])
    expect(O.suggestedTemplates(O.EMPTY_ANSWERS)).toHaveLength(2)
  })

  it('starts with Windows when chosen', () => {
    expect(O.firstPlatform({ ...O.EMPTY_ANSWERS, platforms: ['ios', 'windows'] })).toBe('windows')
    expect(O.firstPlatform({ ...O.EMPTY_ANSWERS, platforms: ['android'] })).toBe('android')
  })

  it('falls back to a fresh start on bad storage', () => {
    expect(O.parseOnboarding('{nope')).toBe(O.INITIAL)
    expect(O.parseOnboarding('{"welcome":"answered"}')).toBe(O.INITIAL)
    expect(O.parseOnboarding(JSON.stringify({ ...O.INITIAL, welcome: 'skipped' })).welcome).toBe('skipped')
  })
})

describe('first question: what to do first', () => {
  it('names the two products in plain words', () => {
    expect(O.PROTECT.map((p) => p.label)).toEqual(['Data loss prevention', 'Mobile device management'])
    expect(O.PROTECT.find((p) => p.id === 'dlp')?.detail).toBe('Stop sensitive files leaving through USB drives, uploads, email and print.')
    expect(O.PROTECT.find((p) => p.id === 'mdm')?.detail).toBe('Keep phones and laptops secure: passcodes, encryption, updates, apps and lost devices.')
  })
})
