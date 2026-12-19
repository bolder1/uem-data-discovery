// Starting layouts for a new dashboard.
import type { WidgetType } from './catalog'
import { uid, type Row } from './model'

type Spec = [span: number, ...types: WidgetType[]][][]

const build = (spec: Spec) => (): Row[] =>
  spec.map((row) => ({
    id: uid('r'),
    columns: row.map(([span, ...types]) => ({ id: uid('c'), span, widgets: types.map((type) => ({ id: uid('w'), type })) })),
  }))

export interface LayoutDef {
  id: 'fleet' | 'compliance' | 'secops' | 'blank'
  name: string
  description: string
  build: () => Row[]
}

export const LAYOUTS: LayoutDef[] = [
  {
    id: 'fleet',
    name: 'Fleet overview',
    description: 'Device counts, compliance and what needs attention.',
    build: build([
      [[3, 'compliance-rate'], [3, 'pending-approvals'], [3, 'policy-coverage'], [3, 'pending-updates']],
      [[4, 'devices-by-os'], [4, 'check-in-freshness'], [4, 'encryption-status']],
      [[6, 'non-compliant-devices'], [6, 'enrollment-trend']],
      [[6, 'recent-policy-changes'], [6, 'admin-activity']],
    ]),
  },
  {
    id: 'compliance',
    name: 'Compliance',
    description: 'Compliance, encryption, OS currency and failing policies.',
    build: build([
      [[3, 'compliance-rate'], [3, 'pending-updates'], [6, 'os-currency']],
      [[6, 'non-compliant-devices'], [6, 'encryption-status']],
      [[6, 'policies-failing'], [6, 'policy-coverage', 'profiles-by-platform']],
    ]),
  },
  {
    id: 'secops',
    name: 'Security operations',
    description: 'Sensitive data, exposure, scans and admin activity.',
    build: build([
      [[3, 'exposed-items'], [3, 'compliance-rate'], [6, 'findings-by-risk']],
      [[6, 'scan-activity'], [6, 'non-compliant-devices']],
      [[12, 'admin-activity']],
    ]),
  },
  { id: 'blank', name: 'Blank', description: 'Start empty and add widgets.', build: () => [] },
]
