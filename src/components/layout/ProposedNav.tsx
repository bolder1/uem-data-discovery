// UEM revamp: the proposed navigation (docs/revamp/03-revamp-plan.md §5).
// Grouped by the admin's job, not by the old products (MDM / DLP / CASB):
// OS is a filter inside pages, never a nav branch. Items whose screens are
// not built yet stay visible but inert, so reviewers see the whole shape.
import { useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import {
  AppWindow, BarChart3, ChevronDown, Cloud, Database, Home, MonitorSmartphone, Settings, ShieldAlert, ShieldCheck, Users,
  type LucideIcon,
} from 'lucide-react'
import { cn } from '@/lib/utils'

interface NavChild {
  label: string
  to?: string // no `to` = not built in this prototype yet
}

interface NavGroup {
  label: string
  icon: LucideIcon
  to?: string // a group with no children links straight to a page
  children?: NavChild[]
}

const proposedNav: NavGroup[] = [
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

const settingsGroup: NavGroup = {
  label: 'Settings',
  icon: Settings,
  children: [{ label: 'Getting started', to: '/getting-started' }, { label: 'Organization', to: '/settings/organization' }, { label: 'Admins and roles', to: '/settings/admins' }, { label: 'Integrations', to: '/settings/integrations' }, { label: 'Agent deployment', to: '/settings/agent' }],
}

/** Every built link, longest first, so `/devices/activity` wins over `/devices`. */
const allLinks = [...proposedNav, settingsGroup]
  .flatMap((g) => [g.to, ...(g.children ?? []).map((c) => c.to)])
  .filter((to): to is string => !!to)
  .sort((a, b) => b.length - a.length)

function activeLink(pathname: string) {
  return allLinks.find((to) => pathname === to || pathname.startsWith(`${to}/`))
}

const rowBase = 'flex w-full items-center gap-2.5 rounded-md px-3 py-2 text-sm transition-colors'

function Group({ group, active, onNavigate }: { group: NavGroup; active?: string; onNavigate?: () => void }) {
  const Icon = group.icon
  const holdsActive = group.to === active || !!group.children?.some((c) => c.to === active)
  // Follows the page until the admin toggles it themselves.
  const [toggled, setOpen] = useState<boolean | null>(null)
  const open = toggled ?? holdsActive

  if (!group.children) {
    return (
      <Link
        to={group.to!}
        onClick={onNavigate}
        aria-current={holdsActive ? 'page' : undefined}
        className={cn(rowBase, holdsActive ? 'bg-sidebar-accent font-medium text-sidebar-accent-foreground' : 'text-sidebar-foreground hover:bg-sidebar-hover')}
      >
        <Icon className={cn('size-4 shrink-0', !holdsActive && 'text-sidebar-muted')} />
        <span className="truncate">{group.label}</span>
      </Link>
    )
  }

  return (
    <div>
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen(!open)}
        className={cn(rowBase, holdsActive ? 'font-medium text-sidebar-strong' : 'text-sidebar-foreground hover:bg-sidebar-hover')}
      >
        <Icon className={cn('size-4 shrink-0', holdsActive ? 'text-brand' : 'text-sidebar-muted')} />
        <span className="flex-1 truncate text-left">{group.label}</span>
        <ChevronDown className={cn('size-4 text-sidebar-muted transition-transform', open && 'rotate-180')} />
      </button>
      {open && (
        <div className="mt-0.5 space-y-0.5">
          {group.children.map((c) =>
            c.to ? (
              <Link
                key={c.label}
                to={c.to}
                onClick={onNavigate}
                aria-current={c.to === active ? 'page' : undefined}
                className={cn(
                  rowBase,
                  'py-1.5 pl-9',
                  c.to === active ? 'bg-sidebar-accent font-medium text-sidebar-accent-foreground' : 'text-sidebar-foreground hover:bg-sidebar-hover',
                )}
              >
                <span className="truncate">{c.label}</span>
              </Link>
            ) : (
              <div key={c.label} title="Not built in this prototype yet" className={cn(rowBase, 'cursor-default py-1.5 pl-9 text-sidebar-muted')}>
                <span className="flex-1 truncate">{c.label}</span>
                <span className="rounded border border-sidebar-border px-1 text-3xs font-medium uppercase">Soon</span>
              </div>
            ),
          )}
        </div>
      )}
    </div>
  )
}

export function ProposedNav({ onNavigate }: { onNavigate?: () => void }) {
  const { pathname } = useLocation()
  const active = activeLink(pathname)
  return (
    <>
      <nav aria-label="Main" className="flex-1 space-y-0.5 overflow-y-auto px-3 py-4">
        {proposedNav.map((g) => (
          <Group key={g.label} group={g} active={active} onNavigate={onNavigate} />
        ))}
      </nav>
      <div className="border-t border-sidebar-border px-3 py-2">
        <Group group={settingsGroup} active={active} onNavigate={onNavigate} />
      </div>
    </>
  )
}
