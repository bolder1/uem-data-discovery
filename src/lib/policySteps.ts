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
