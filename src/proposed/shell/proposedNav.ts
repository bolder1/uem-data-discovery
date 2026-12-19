// The Proposed rail, as data: the rail, Ctrl+K and the page titles all read this one model.
import {
  Activity,
  AppWindow,
  Blocks,
  BookMarked,
  ClipboardList,
  Database,
  FileSearch,
  Filter,
  FolderTree,
  Inbox,
  LayoutDashboard,
  LayoutTemplate,
  type LucideIcon,
  Monitor,
  MonitorSmartphone,
  Palette,
  PanelsTopLeft,
  Settings,
  ShieldCheck,
  Smartphone,
  SlidersHorizontal,
  Store,
  Tags,
  Workflow,
} from 'lucide-react'

export interface NavRow {
  id: string
  label: string
  icon: LucideIcon
  to: string
  soon?: boolean
}

export interface NavSection {
  id: 'top' | 'devices' | 'policies' | 'apps' | 'data' | 'portal' | 'automation' | 'foot'
  label?: string
  foldable: boolean
  rows: NavRow[]
}

export const NAV: NavSection[] = [
  { id: 'top', foldable: false, rows: [{ id: 'home', label: 'Home', icon: LayoutDashboard, to: '/p' }] },
  {
    id: 'devices',
    label: 'Devices',
    foldable: true,
    rows: [
      { id: 'devices', label: 'All devices', icon: MonitorSmartphone, to: '/p/devices' },
      { id: 'device-activity', label: 'Activity', icon: Activity, to: '/p/devices/activity' },
    ],
  },
  {
    id: 'policies',
    label: 'Policies',
    foldable: true,
    rows: [
      { id: 'windows-policies', label: 'Windows policies', icon: Monitor, to: '/p/mdm/windows/policies' },
      { id: 'apple-profiles', label: 'Apple profiles', icon: Smartphone, to: '/p/mdm/apple/profiles' },
      { id: 'templates', label: 'Templates', icon: LayoutTemplate, to: '/p/templates' },
    ],
  },
  {
    id: 'apps',
    label: 'Apps',
    foldable: true,
    rows: [
      { id: 'app-management', label: 'Application management', icon: AppWindow, to: '/p/application-management' },
      { id: 'app-library', label: 'App library', icon: Blocks, to: '/p/mdm/apple/app-library' },
      { id: 'categories', label: 'Categories', icon: Tags, to: '/p/mdm/categories' },
    ],
  },
  {
    id: 'data',
    label: 'Data protection',
    foldable: true,
    rows: [
      { id: 'dd-dashboard', label: 'Data discovery', icon: Database, to: '/p/data-discovery' },
      { id: 'dd-sources', label: 'Sources', icon: FolderTree, to: '/p/data-discovery/sources' },
      { id: 'dd-policies', label: 'Discovery policies', icon: ShieldCheck, to: '/p/data-discovery/policies' },
      { id: 'dd-results', label: 'Results', icon: FileSearch, to: '/p/data-discovery/results' },
      { id: 'content-filtering', label: 'Content filtering', icon: Filter, to: '/p/content-filtering' },
    ],
  },
  {
    id: 'portal',
    label: 'Self-service portal',
    foldable: true,
    rows: [
      { id: 'portal-overview', label: 'Overview', icon: PanelsTopLeft, to: '/p/portal' },
      { id: 'portal-approvals', label: 'Approvals', icon: Inbox, to: '/p/portal/approvals' },
      { id: 'portal-devices', label: 'Portal devices', icon: MonitorSmartphone, to: '/p/portal/devices' },
      { id: 'portal-sections', label: 'Sections', icon: SlidersHorizontal, to: '/p/portal/sections' },
      { id: 'portal-branding', label: 'Branding', icon: Palette, to: '/p/portal/branding' },
      { id: 'portal-catalog', label: 'Catalog', icon: Store, to: '/p/portal/catalog' },
      { id: 'portal-form', label: 'Request form', icon: ClipboardList, to: '/p/portal/form' },
      { id: 'portal-bookmarks', label: 'Bookmarks', icon: BookMarked, to: '/p/portal/bookmarks' },
    ],
  },
  {
    id: 'automation',
    label: 'Automation',
    foldable: true,
    rows: [{ id: 'workflows', label: 'Workflows', icon: Workflow, to: '/p/automation', soon: true }],
  },
  {
    id: 'foot',
    foldable: false,
    rows: [
      { id: 'settings', label: 'Settings', icon: Settings, to: '/p/settings' },
      { id: 'appearance', label: 'Appearance', icon: Palette, to: '/p/appearance' },
    ],
  },
]

export const allRows = (): NavRow[] => NAV.flatMap((s) => s.rows)

/** The row a path belongs to: the longest row path that is the path or a parent of it. */
export function findRow(pathname: string): NavRow | undefined {
  let best: NavRow | undefined
  for (const r of allRows()) {
    const hit = pathname === r.to || pathname.startsWith(r.to + '/')
    if (hit && (!best || r.to.length > best.to.length)) best = r
  }
  return best
}

export const sectionOfRow = (rowId: string): NavSection | undefined =>
  NAV.find((s) => s.rows.some((r) => r.id === rowId))
