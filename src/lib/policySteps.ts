// Create policy (IDP look): Next is never greyed out. Pressed on an unfinished step, it stays put and
// says why, under the question that needs an answer.

export interface PolicyDraft {
  kind?: string
  name: string
  all: boolean
  include: string[]
}

export type StepField = 'kind' | 'name' | 'assign'

const FIELDS: (StepField | null)[] = ['kind', 'name', 'assign', null]

/** What each unfinished step says, shown under its question with role="alert". */
const REASONS: Record<StepField, string> = {
  kind: 'Choose what this policy does to continue.',
  name: 'Give the policy a name.',
  assign: 'Choose who it applies to, or turn on All.',
}

/** The field a step's reason sits under; the review step has none. */
export function fieldOf(step: number): StepField | null {
  return FIELDS[step] ?? null
}

/** The sentence to show when Next is pressed on `step`, or null when the step is complete. */
export function stepIssue(step: number, d: PolicyDraft): string | null {
  const field = fieldOf(step)
  const missing =
    field === 'kind' ? !d.kind
    : field === 'name' ? d.name.trim().length === 0
    : field === 'assign' ? !d.all && d.include.length === 0
    : false
  return field && missing ? REASONS[field] : null
}

export interface StepFlow {
  step: number
  /** Next was pressed on this step while it was unfinished: show its reason. */
  tried: boolean
  /** Failed Next presses so far; each one re-announces the reason and brings it into view. */
  attempt: number
}

export type StepFlowAction = { type: 'next'; draft: PolicyDraft } | { type: 'goTo'; step: number }

/** IDP Next / step moves: a failed Next stays put; any move to a step starts it with no reason showing. */
export function stepFlow(s: StepFlow, a: StepFlowAction): StepFlow {
  if (a.type === 'goTo') return { ...s, step: a.step, tried: false }
  return stepIssue(s.step, a.draft) ? { ...s, tried: true, attempt: s.attempt + 1 } : { ...s, step: s.step + 1, tried: false }
}

/** The description a new policy is saved with: what was typed, or the kind's summary when left empty. */
export function savedDescription(typed: string, summary: string): { text: string; isDefault: boolean } {
  const text = typed.trim()
  return text ? { text, isDefault: false } : { text: summary, isDefault: true }
}
