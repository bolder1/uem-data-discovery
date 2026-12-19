import { describe, expect, it } from 'vitest'
import { fieldOf, stepIssue, type PolicyDraft } from './policySteps'

const done: PolicyDraft = { kind: 'usb-storage', name: 'Finance USB storage', all: false, include: ['Finance laptops'] }
const sentence = expect.stringMatching(/^[A-Z].{8,}[.]$/)

describe('stepIssue', () => {
  it('step 1 needs something chosen', () => {
    expect(stepIssue(0, { ...done, kind: undefined })).toEqual(sentence)
    expect(stepIssue(0, done)).toBeNull()
  })
  it('step 2 needs a name; spaces alone do not count', () => {
    expect(stepIssue(1, { ...done, name: '   ' })).toEqual(sentence)
    expect(stepIssue(1, done)).toBeNull()
  })
  it('step 3 needs someone to reach: All, or at least one group', () => {
    expect(stepIssue(2, { ...done, include: [] })).toEqual(sentence)
    expect(stepIssue(2, { ...done, include: [], all: true })).toBeNull()
    expect(stepIssue(2, done)).toBeNull()
  })
  it('the review step never blocks', () => {
    expect(stepIssue(3, { name: '', all: false, include: [] })).toBeNull()
  })
  it('each step has its own sentence', () => {
    const empty: PolicyDraft = { name: '', all: false, include: [] }
    expect(new Set([0, 1, 2].map((s) => stepIssue(s, empty))).size).toBe(3)
  })
})

describe('fieldOf', () => {
  it('names the field each reason sits under', () => {
    expect([0, 1, 2, 3].map(fieldOf)).toEqual(['kind', 'name', 'assign', null])
  })
})
