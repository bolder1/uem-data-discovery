// The proposed navigation's links (see ProposedNav.tsx), kept apart from the component so the Developer role can trim them.
import {
  AppWindow, BarChart3, Cloud, Database, Home, MonitorSmartphone, Settings, ShieldAlert, ShieldCheck, Users,
  type LucideIcon,
} from 'lucide-react'

export interface NavChild {
  label: string
  to?: string // no `to` = not built in this prototype yet
}

export interface NavGroup {
  label: string
  icon: LucideIcon
  to?: string // a group with no children links straight to a page
  children?: NavChild[]
}

export const proposedNav: NavGroup[] = [
  { label: 'Home', icon: Home, to: '/home' },
  {
    label: 'Incidents',
    icon: ShieldAlert,
    children: [{ label: 'All incidents', to: '/incidents' }, { label: 'Quarantine', to: '/incidents/quarantine' }, { label: 'Event explorer', to: '/incidents/events' }],
  },
  {
    label: 'Devices',
    icon: MonitorSmartphone,
    children: [
      { label: 'All devices', to: '/devices' },
      { label: 'Groups', to: '/devices/groups' },
      { label: 'Enrollment', to: '/devices/enroll' },
      { label: 'Patches', to: '/devices/patches' },
      { label: 'Device activity', to: '/devices/activity' },
    ],
  },
  {
    label: 'People',
    icon: Users,
    children: [{ label: 'Users', to: '/people/users' }, { label: 'User groups', to: '/people/groups' }, { label: 'Directory sources', to: '/people/directory' }],
  },
  {
    label: 'Apps',
    icon: AppWindow,
    children: [
      { label: 'App library', to: '/mdm/apple/app-library' },
      { label: 'App management', to: '/application-management' },
      { label: 'Categories', to: '/mdm/categories' },
    ],
  },
  {
    label: 'Cloud apps',
    icon: Cloud,
    children: [{ label: 'All cloud apps', to: '/cloud-apps' }, { label: 'Access rules', to: '/policies?type=Cloud+access' }],
  },
  {
    label: 'Data',
    icon: Database,
    children: [
      { label: 'Overview', to: '/data-discovery' },
      { label: 'Findings', to: '/data-discovery/results' },
      { label: 'Sources', to: '/data-discovery/sources' },
      { label: 'Scan jobs', to: '/data-discovery/scans' },
    ],
  },
  {
    label: 'Policies',
    icon: ShieldCheck,
    children: [
      { label: 'All policies', to: '/policies' },
      { label: 'Automations', to: '/policies/automations' },
      { label: 'Windows policies', to: '/mdm/windows/policies' },
      { label: 'Apple profiles', to: '/mdm/apple/profiles' },
      { label: 'Scan policies', to: '/data-discovery/policies' },
      { label: 'Classifiers', to: '/content-filtering/classification' },
      { label: 'Rule dictionary', to: '/content-filtering/rule-dictionary' },
    ],
  },
  { label: 'Reports', icon: BarChart3, children: [{ label: 'Report library', to: '/reports' }, { label: 'Scheduled', to: '/reports/scheduled' }, { label: 'Audit log', to: '/reports/audit' }] },
]

export const settingsGroup: NavGroup = {
  label: 'Settings',
  icon: Settings,
  children: [{ label: 'Getting started', to: '/getting-started' }, { label: 'Organization', to: '/settings/organization' }, { label: 'Admins and roles', to: '/settings/admins' }, { label: 'Integrations', to: '/settings/integrations' }, { label: 'Agent deployment', to: '/settings/agent' }],
}
