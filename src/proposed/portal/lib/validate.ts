import type { FormField } from './types'

export type Answers = Record<string, string | boolean>

/** A field counts as filled when it has a non-blank value (or is ticked, for checkboxes). */
export function isFilled(field: FormField, value: string | boolean | undefined) {
  if (field.type === 'checkbox') return value === true
  return typeof value === 'string' && value.trim().length > 0
}

/** Message shown under a required field the user left empty. */
export function missingFieldMessage(field: FormField) {
  // TODO(human): write the wording per field type. Admins type labels as questions
  // ("How soon do you need it?"), so gluing "Enter " onto the label reads badly.
  // field.type is 'text' | 'textarea' | 'select' | 'checkbox' | 'date'.
  return field.type === 'checkbox' ? 'Tick this box to continue.' : `Enter ${field.label.replace(/\?$/, '').toLowerCase()}.`
}

/** Returns one message per missing required field, keyed by field id. Empty object = valid. */
export function validateRequest(appName: string, fields: FormField[], answers: Answers) {
  const errors: Record<string, string> = {}
  if (!appName.trim()) errors.__app = 'Choose an app or type its name.'
  for (const f of fields) {
    if (f.required && !isFilled(f, answers[f.id])) errors[f.id] = missingFieldMessage(f)
  }
  return errors
}
